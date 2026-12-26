-- Event forms and volunteer data. Run after supabase/setup.sql.
-- Photos are stored with the submission in a private table so deletion is atomic.
create table if not exists public.volunteer_forms (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 120),
  description text not null default '' check (length(description) <= 2000),
  status text not null default 'closed' check (status in ('open', 'closed')),
  questions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.volunteer_submissions (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.volunteer_forms(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  answers jsonb not null default '{}'::jsonb,
  questions_snapshot jsonb not null default '[]'::jsonb,
  review_status text not null default 'new' check (review_status in ('new', 'shortlisted', 'not_selected')),
  created_at timestamptz not null default now(),
  unique (form_id, email),
  unique (form_id, phone)
);

create table if not exists private.volunteer_photos (
  submission_id uuid primary key references public.volunteer_submissions(id) on delete cascade,
  mime_type text not null check (mime_type = 'image/jpeg'),
  photo bytea not null
);

alter table public.volunteer_forms enable row level security;
alter table public.volunteer_submissions enable row level security;
alter table private.volunteer_photos enable row level security;
revoke all on public.volunteer_forms, public.volunteer_submissions, private.volunteer_photos from public, anon, authenticated;
grant select, insert, update, delete on public.volunteer_forms to authenticated;
grant select, delete on public.volunteer_submissions to authenticated;
grant update (review_status) on public.volunteer_submissions to authenticated;

drop policy if exists "Admins manage volunteer forms" on public.volunteer_forms;
create policy "Admins manage volunteer forms" on public.volunteer_forms for all to authenticated
  using (public.is_site_admin()) with check (public.is_site_admin());
drop policy if exists "Admins read volunteer submissions" on public.volunteer_submissions;
create policy "Admins read volunteer submissions" on public.volunteer_submissions for select to authenticated
  using (public.is_site_admin());
drop policy if exists "Admins update volunteer status" on public.volunteer_submissions;
create policy "Admins update volunteer status" on public.volunteer_submissions for update to authenticated
  using (public.is_site_admin()) with check (public.is_site_admin());
drop policy if exists "Admins delete volunteer submissions" on public.volunteer_submissions;
create policy "Admins delete volunteer submissions" on public.volunteer_submissions for delete to authenticated
  using (public.is_site_admin());

create or replace function private.validate_volunteer_form() returns trigger
language plpgsql set search_path = '' as $$
declare q jsonb; opt jsonb; ids text[] := '{}';
begin
  if jsonb_typeof(new.questions) <> 'array' or jsonb_array_length(new.questions) > 20 then
    raise exception 'A form can have at most 20 extra questions';
  end if;
  for q in select value from jsonb_array_elements(new.questions) loop
    if jsonb_typeof(q) <> 'object' or coalesce(q->>'id','') !~ '^[a-zA-Z0-9_-]{1,64}$'
       or length(trim(coalesce(q->>'label',''))) not between 1 and 200
       or coalesce(q->>'type','') not in ('short','long','number','choice','multiple')
       or jsonb_typeof(q->'required') is distinct from 'boolean'
       or (q->>'id') = any(ids) then
      raise exception 'Invalid question';
    end if;
    ids := array_append(ids, q->>'id');
    if q->>'type' in ('choice','multiple') then
      if jsonb_typeof(q->'options') is distinct from 'array' or jsonb_array_length(q->'options') not between 1 and 20 then
        raise exception 'Choice questions need 1 to 20 options';
      end if;
      for opt in select value from jsonb_array_elements(q->'options') loop
        if jsonb_typeof(opt) <> 'string' or length(trim(opt #>> '{}')) not between 1 and 120 then
          raise exception 'Invalid choice';
        end if;
      end loop;
    end if;
  end loop;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists validate_volunteer_form on public.volunteer_forms;
create trigger validate_volunteer_form before insert or update on public.volunteer_forms
for each row execute function private.validate_volunteer_form();

create or replace function public.get_volunteer_form(p_form_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when status = 'open' then jsonb_build_object('id',id,'title',title,'description',description,'status',status,'questions',questions)
              else jsonb_build_object('status','closed') end
  from public.volunteer_forms where id = p_form_id;
$$;
revoke all on function public.get_volunteer_form(uuid) from public;
grant execute on function public.get_volunteer_form(uuid) to anon, authenticated;

create or replace function public.submit_volunteer_form(
  p_form_id uuid, p_name text, p_email text, p_phone text, p_photo text, p_answers jsonb, p_consent boolean
) returns void language plpgsql security definer set search_path = '' as $$
declare f public.volunteer_forms%rowtype; q jsonb; answer jsonb; item jsonb; photo_bytes bytea; normalized_email text; normalized_phone text; submission_id uuid;
begin
  select * into f from public.volunteer_forms where id = p_form_id for update;
  if not found or f.status <> 'open' then raise exception 'FORM_CLOSED'; end if;
  if (select count(*) from public.volunteer_submissions where form_id = p_form_id) >= 1000 then raise exception 'FORM_FULL'; end if;
  normalized_email := lower(trim(coalesce(p_email,'')));
  normalized_phone := regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g');
  if length(normalized_phone) = 12 and left(normalized_phone,2) = '91' then normalized_phone := right(normalized_phone,10); end if;
  if length(normalized_phone) = 11 and left(normalized_phone,1) = '0' then normalized_phone := right(normalized_phone,10); end if;
  if length(trim(coalesce(p_name,''))) not between 1 and 120
     or length(normalized_email) > 254 or normalized_email !~ '^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$'
     or normalized_phone !~ '^[6-9][0-9]{9}$' or p_consent is not true then raise exception 'INVALID_DETAILS'; end if;
  if p_photo is null or length(p_photo) > 560000 then raise exception 'INVALID_PHOTO'; end if;
  begin photo_bytes := decode(p_photo, 'base64'); exception when others then raise exception 'INVALID_PHOTO'; end;
  if octet_length(photo_bytes) < 100 or octet_length(photo_bytes) > 400000
     or encode(substring(photo_bytes from 1 for 3),'hex') <> 'ffd8ff' then raise exception 'INVALID_PHOTO'; end if;
  if jsonb_typeof(p_answers) is distinct from 'object' or length(p_answers::text) > 30000 then raise exception 'INVALID_ANSWERS'; end if;
  if exists (select 1 from jsonb_object_keys(p_answers) as k where not exists (select 1 from jsonb_array_elements(f.questions) q1 where q1->>'id' = k)) then raise exception 'INVALID_ANSWERS'; end if;
  for q in select value from jsonb_array_elements(f.questions) loop
    answer := p_answers -> (q->>'id');
    if answer is null or answer = 'null'::jsonb or answer = '""'::jsonb or answer = '[]'::jsonb then
      if (q->>'required')::boolean then raise exception 'REQUIRED_ANSWER'; end if;
      continue;
    end if;
    if q->>'type' = 'multiple' then
      if jsonb_typeof(answer) <> 'array' or jsonb_array_length(answer) > 20 then raise exception 'INVALID_ANSWERS'; end if;
      for item in select value from jsonb_array_elements(answer) loop
        if jsonb_typeof(item) <> 'string' or not (q->'options' @> jsonb_build_array(item)) then raise exception 'INVALID_ANSWERS'; end if;
      end loop;
    else
      if jsonb_typeof(answer) <> 'string' or length(answer #>> '{}') > 2000 then raise exception 'INVALID_ANSWERS'; end if;
      if (q->>'required')::boolean and length(trim(answer #>> '{}')) = 0 then raise exception 'REQUIRED_ANSWER'; end if;
      if q->>'type' = 'choice' and not (q->'options' @> jsonb_build_array(answer)) then raise exception 'INVALID_ANSWERS'; end if;
      if q->>'type' = 'number' and (answer #>> '{}') !~ '^\-?[0-9]+(\.[0-9]+)?$' then raise exception 'INVALID_ANSWERS'; end if;
    end if;
  end loop;
  begin
    insert into public.volunteer_submissions(form_id,full_name,email,phone,answers,questions_snapshot)
    values (p_form_id,trim(p_name),normalized_email,normalized_phone,p_answers,f.questions) returning id into submission_id;
    insert into private.volunteer_photos(submission_id,mime_type,photo) values (submission_id,'image/jpeg',photo_bytes);
  exception when unique_violation then raise exception 'DUPLICATE_REGISTRATION'; end;
end $$;
revoke all on function public.submit_volunteer_form(uuid,text,text,text,text,jsonb,boolean) from public;
grant execute on function public.submit_volunteer_form(uuid,text,text,text,text,jsonb,boolean) to anon, authenticated;

create or replace function public.get_volunteer_photo(p_submission_id uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.is_site_admin() is not true then raise exception 'NOT_AUTHORIZED'; end if;
  return (select encode(photo,'base64') from private.volunteer_photos where submission_id = p_submission_id);
end $$;
revoke all on function public.get_volunteer_photo(uuid) from public, anon;
grant execute on function public.get_volunteer_photo(uuid) to authenticated;
