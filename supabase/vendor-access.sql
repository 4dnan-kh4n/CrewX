-- Run after volunteer-forms.sql. Vendor accounts must already exist in Supabase Auth.
create table if not exists private.volunteer_vendor_access (
  form_id uuid not null references public.volunteer_forms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (form_id, user_id)
);
alter table private.volunteer_vendor_access enable row level security;
revoke all on private.volunteer_vendor_access from public, anon, authenticated;
-- Existing assignments retain their previous shortlisting rights during the upgrade.
alter table private.volunteer_vendor_access add column if not exists can_shortlist boolean not null default true;
create table if not exists private.vendor_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table private.vendor_accounts enable row level security;
revoke all on private.vendor_accounts from public, anon, authenticated;
insert into private.vendor_accounts(user_id)
  select distinct a.user_id from private.volunteer_vendor_access a
  where not exists (select 1 from private.site_admins s where s.user_id=a.user_id)
  on conflict do nothing;

create or replace function public.vendor_can_review(p_form_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.volunteer_vendor_access a where a.form_id=p_form_id and a.user_id=auth.uid());
$$;
revoke all on function public.vendor_can_review(uuid) from public, anon;
grant execute on function public.vendor_can_review(uuid) to authenticated;

create or replace function public.vendor_can_shortlist(p_form_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.volunteer_vendor_access a where a.form_id=p_form_id and a.user_id=auth.uid() and a.can_shortlist);
$$;
revoke all on function public.vendor_can_shortlist(uuid) from public, anon;
grant execute on function public.vendor_can_shortlist(uuid) to authenticated;

drop policy if exists "Vendors read assigned forms" on public.volunteer_forms;
create policy "Vendors read assigned forms" on public.volunteer_forms for select to authenticated using (public.vendor_can_review(id));
drop policy if exists "Vendors read assigned submissions" on public.volunteer_submissions;
drop policy if exists "Vendors review assigned submissions" on public.volunteer_submissions;

-- Redact common contact formats before any text is returned to a vendor.
-- Obfuscated contact details and text in photos cannot be detected reliably.
create or replace function private.redact_vendor_text(p_text text) returns text
language sql immutable set search_path = '' as $$
  select pg_catalog.regexp_replace(
    pg_catalog.regexp_replace(coalesce(p_text,''), '[[:alnum:]._%+\-]+[[:space:]]*@[[:space:]]*[[:alnum:].\-]+\.[[:alpha:]]{2,}', '[email hidden]', 'gi'),
    '(\+?[0-9][ ()-]*){9,14}[0-9]', '[phone hidden]', 'g');
$$;
revoke all on function private.redact_vendor_text(text) from public, anon, authenticated;

-- Never give vendors table access: all masking happens inside this restricted function.
create or replace function public.list_vendor_submissions(p_form_id uuid, p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if public.vendor_can_review(p_form_id) is not true then raise exception 'NOT_AUTHORIZED'; end if;
  if p_offset is null or p_offset < 0 or p_offset > 10000 then raise exception 'INVALID_OFFSET'; end if;
  select jsonb_build_object(
    'count',(select count(*) from public.volunteer_submissions where form_id=p_form_id),
    'can_shortlist',public.vendor_can_shortlist(p_form_id),
    'rows',coalesce(jsonb_agg(jsonb_build_object(
      'id',s.id,
      'full_name',case when s.full_name ~ '^[[:alpha:] .''-]{1,120}$' then s.full_name else 'Volunteer' end,
      'email','***@***.***', 'phone','XXXXXX'||right(s.phone,4),
      'review_status',s.review_status,'created_at',s.created_at,
      'questions_snapshot',safe.questions,'answers',safe.answers
    ) order by s.created_at desc, s.id desc),'[]'::jsonb)
  ) into result
  from (select * from public.volunteer_submissions where form_id=p_form_id order by created_at desc,id desc limit 24 offset p_offset) s
  cross join lateral (
    select coalesce(jsonb_agg(jsonb_build_object('id','safe-'||ordinal,'label',private.redact_vendor_text(q->>'label')) order by ordinal),'[]'::jsonb) as questions,
           coalesce(jsonb_object_agg('safe-'||ordinal,case
             when s.answers->(q->>'id') is null or s.answers->(q->>'id') = 'null'::jsonb then 'null'::jsonb
             when lower(q->>'label') ~ '(e-?mail|mobile|phone|telephone|whats.?app|contact)' then to_jsonb('[contact hidden]'::text)
             when jsonb_typeof(s.answers->(q->>'id'))='string' then to_jsonb(private.redact_vendor_text(s.answers->>(q->>'id')))
             when jsonb_typeof(s.answers->(q->>'id'))='array' then (select coalesce(jsonb_agg(private.redact_vendor_text(item #>> '{}') order by n),'[]'::jsonb) from jsonb_array_elements(s.answers->(q->>'id')) with ordinality as entry(item,n))
             else to_jsonb('[answer hidden]'::text) end),'{}'::jsonb) as answers
    from jsonb_array_elements(s.questions_snapshot) with ordinality as question(q,ordinal)
  ) safe;
  return result;
end $$;
revoke all on function public.list_vendor_submissions(uuid,integer) from public, anon;
grant execute on function public.list_vendor_submissions(uuid,integer) to authenticated;

create or replace function public.set_vendor_review_status(p_submission_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_status not in ('new','shortlisted','not_selected') or p_status is null then raise exception 'INVALID_STATUS'; end if;
  update public.volunteer_submissions set review_status=p_status
    where id=p_submission_id and public.vendor_can_shortlist(form_id);
  if not found then raise exception 'NOT_AUTHORIZED'; end if;
end $$;
revoke all on function public.set_vendor_review_status(uuid,text) from public, anon;
grant execute on function public.set_vendor_review_status(uuid,text) to authenticated;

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
  select u.id into target_id from auth.users u join private.vendor_accounts v on v.user_id=u.id
    where lower(u.email)=lower(trim(p_email)) and u.email_confirmed_at is not null limit 1;
  if target_id is null then raise exception 'USER_NOT_FOUND'; end if;
  if not exists (select 1 from public.volunteer_forms where id=p_form_id) then raise exception 'FORM_NOT_FOUND'; end if;
  if p_grant then
    if public.vendor_privacy_ready() is not true then raise exception 'PRIVACY_SETUP_REQUIRED'; end if;
    perform public.set_vendor_event_permission(p_form_id,target_id,'view');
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

create or replace function public.register_vendor_account(p_email text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare target_id uuid;
begin
  if public.is_site_admin() is not true then raise exception 'NOT_AUTHORIZED'; end if;
  select u.id into target_id from auth.users u where lower(u.email)=lower(trim(p_email)) and u.email_confirmed_at is not null
    and not exists (select 1 from private.site_admins s where s.user_id=u.id) limit 1;
  if target_id is null then raise exception 'VENDOR_NOT_FOUND'; end if;
  insert into private.vendor_accounts(user_id) values (target_id) on conflict do nothing;
  return target_id;
end $$;
revoke all on function public.register_vendor_account(text) from public, anon;
grant execute on function public.register_vendor_account(text) to authenticated;

create or replace function public.list_vendor_accounts() returns table(user_id uuid,email text,created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.is_site_admin() is not true then raise exception 'NOT_AUTHORIZED'; end if;
  return query select v.user_id,u.email::text,v.created_at from private.vendor_accounts v join auth.users u on u.id=v.user_id
    where not exists (select 1 from private.site_admins s where s.user_id=v.user_id) order by lower(u.email);
end $$;
revoke all on function public.list_vendor_accounts() from public, anon;
grant execute on function public.list_vendor_accounts() to authenticated;

create or replace function public.get_vendor_account(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_site_admin() is true and exists (
    select 1 from private.vendor_accounts v where v.user_id=p_user_id
      and not exists (select 1 from private.site_admins s where s.user_id=v.user_id)
  );
$$;
revoke all on function public.get_vendor_account(uuid) from public, anon;
grant execute on function public.get_vendor_account(uuid) to authenticated;

create or replace function public.set_vendor_event_permission(p_form_id uuid,p_user_id uuid,p_permission text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.is_site_admin() is not true then raise exception 'NOT_AUTHORIZED'; end if;
  if p_permission is null or p_permission not in ('view','shortlist','remove') then raise exception 'INVALID_PERMISSION'; end if;
  if not exists (select 1 from public.volunteer_forms where id=p_form_id) then raise exception 'FORM_NOT_FOUND'; end if;
  if p_permission='remove' then
    delete from private.volunteer_vendor_access where form_id=p_form_id and user_id=p_user_id;
    return;
  end if;
  if public.vendor_privacy_ready() is not true then raise exception 'PRIVACY_SETUP_REQUIRED'; end if;
  if public.get_vendor_account(p_user_id) is not true then raise exception 'VENDOR_NOT_FOUND'; end if;
  insert into private.volunteer_vendor_access(form_id,user_id,can_shortlist) values (p_form_id,p_user_id,p_permission='shortlist')
    on conflict (form_id,user_id) do update set can_shortlist=excluded.can_shortlist;
end $$;
revoke all on function public.set_vendor_event_permission(uuid,uuid,text) from public, anon;
grant execute on function public.set_vendor_event_permission(uuid,uuid,text) to authenticated;

create or replace function public.list_event_vendor_rights(p_form_id uuid) returns table(user_id uuid,email text,can_shortlist boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.is_site_admin() is not true then raise exception 'NOT_AUTHORIZED'; end if;
  return query select a.user_id,u.email::text,a.can_shortlist from private.volunteer_vendor_access a join auth.users u on u.id=a.user_id
    join private.vendor_accounts v on v.user_id=a.user_id where a.form_id=p_form_id order by lower(u.email);
end $$;
revoke all on function public.list_event_vendor_rights(uuid) from public, anon;
grant execute on function public.list_event_vendor_rights(uuid) to authenticated;

-- Account creation must not enable vendor access until contact masking is installed.
create or replace function public.vendor_privacy_ready() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_site_admin() is true
    and pg_catalog.to_regprocedure('public.list_vendor_submissions(uuid,integer)') is not null
    and pg_catalog.to_regprocedure('public.set_vendor_review_status(uuid,text)') is not null
    and pg_catalog.to_regprocedure('public.set_vendor_event_permission(uuid,uuid,text)') is not null
    and not exists (
      select 1 from pg_catalog.pg_policies
      where schemaname='public' and tablename='volunteer_submissions'
        and policyname in ('Vendors read assigned submissions','Vendors review assigned submissions')
    );
$$;
revoke all on function public.vendor_privacy_ready() from public, anon;
grant execute on function public.vendor_privacy_ready() to authenticated;
