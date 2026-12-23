-- Run in the Supabase SQL editor, then add the authorised user's UUID below.
create schema if not exists private;
create table if not exists private.site_admins (user_id uuid primary key references auth.users(id) on delete cascade);
revoke all on schema private from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;

create or replace function public.is_site_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from private.site_admins where user_id = auth.uid()); $$;
revoke all on function public.is_site_admin() from public, anon;
grant execute on function public.is_site_admin() to authenticated;

create table if not exists public.site_content (
  id text primary key check (id = 'published'),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update on public.site_content to authenticated;
drop policy if exists "Anyone can read published content" on public.site_content;
create policy "Anyone can read published content" on public.site_content for select to anon, authenticated using (true);
drop policy if exists "Admins can insert content" on public.site_content;
create policy "Admins can insert content" on public.site_content for insert to authenticated with check (public.is_site_admin());
drop policy if exists "Admins can update content" on public.site_content;
create policy "Admins can update content" on public.site_content for update to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('website-images', 'website-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];
drop policy if exists "Admins can upload website images" on storage.objects;
create policy "Admins can upload website images" on storage.objects for insert to authenticated with check (bucket_id = 'website-images' and public.is_site_admin());

-- Replace the UUID with the Auth user ID created in the dashboard, then run:
-- insert into private.site_admins (user_id) values ('00000000-0000-0000-0000-000000000000') on conflict do nothing;
