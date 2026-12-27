-- Run after volunteer-forms.sql. Vendor accounts must already exist in Supabase Auth.
create table if not exists private.volunteer_vendor_access (
  form_id uuid not null references public.volunteer_forms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (form_id, user_id)
);
alter table private.volunteer_vendor_access enable row level security;
revoke all on private.volunteer_vendor_access from public, anon, authenticated;

create or replace function public.vendor_can_review(p_form_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.volunteer_vendor_access a where a.form_id=p_form_id and a.user_id=auth.uid());
$$;
revoke all on function public.vendor_can_review(uuid) from public, anon;
grant execute on function public.vendor_can_review(uuid) to authenticated;

drop policy if exists "Vendors read assigned forms" on public.volunteer_forms;
create policy "Vendors read assigned forms" on public.volunteer_forms for select to authenticated using (public.vendor_can_review(id));
drop policy if exists "Vendors read assigned submissions" on public.volunteer_submissions;
create policy "Vendors read assigned submissions" on public.volunteer_submissions for select to authenticated using (public.vendor_can_review(form_id));
drop policy if exists "Vendors review assigned submissions" on public.volunteer_submissions;
create policy "Vendors review assigned submissions" on public.volunteer_submissions for update to authenticated using (public.vendor_can_review(form_id)) with check (public.vendor_can_review(form_id));

create or replace function public.get_volunteer_photo(p_submission_id uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.is_site_admin() is not true and not exists (
    select 1 from public.volunteer_submissions s where s.id=p_submission_id and public.vendor_can_review(s.form_id)
  ) then raise exception 'NOT_AUTHORIZED'; end if;
  return (select encode(photo,'base64') from private.volunteer_photos where submission_id=p_submission_id);
end $$;
revoke all on function public.get_volunteer_photo(uuid) from public, anon;
grant execute on function public.get_volunteer_photo(uuid) to authenticated;

create or replace function public.manage_vendor_access(p_form_id uuid, p_email text, p_grant boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare target_id uuid;
begin
  if public.is_site_admin() is not true then raise exception 'NOT_AUTHORIZED'; end if;
  if p_grant is null then raise exception 'INVALID_ACTION'; end if;
  select id into target_id from auth.users where lower(email)=lower(trim(p_email)) and email_confirmed_at is not null limit 1;
  if target_id is null then raise exception 'USER_NOT_FOUND'; end if;
  if not exists (select 1 from public.volunteer_forms where id=p_form_id) then raise exception 'FORM_NOT_FOUND'; end if;
  if p_grant then
    insert into private.volunteer_vendor_access(form_id,user_id) values (p_form_id,target_id) on conflict do nothing;
  else
    delete from private.volunteer_vendor_access where form_id=p_form_id and user_id=target_id;
  end if;
end $$;
revoke all on function public.manage_vendor_access(uuid,text,boolean) from public, anon;
grant execute on function public.manage_vendor_access(uuid,text,boolean) to authenticated;

create or replace function public.list_event_vendors(p_form_id uuid) returns table(email text, granted_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.is_site_admin() is not true then raise exception 'NOT_AUTHORIZED'; end if;
  return query select u.email::text, a.created_at from private.volunteer_vendor_access a join auth.users u on u.id=a.user_id where a.form_id=p_form_id order by a.created_at;
end $$;
revoke all on function public.list_event_vendors(uuid) from public, anon;
grant execute on function public.list_event_vendors(uuid) to authenticated;
