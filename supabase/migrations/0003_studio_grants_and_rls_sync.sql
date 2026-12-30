-- ============================================================================
-- Migration 0003: Full authenticated grants, RLS sync & PostgREST reload
-- Idempotent — safe to run directly in Supabase SQL Editor.
-- Zero anon/public access is preserved on every table, function, and bucket.
-- ============================================================================

-- 1. Schema, enum & helper function grants for authenticated role
grant usage on schema public to authenticated;

grant usage on type public.post_kind to authenticated;
grant usage on type public.portfolio_domain to authenticated;
grant usage on type public.post_status to authenticated;
grant usage on type public.attachment_type to authenticated;
grant usage on type public.maintenance_status to authenticated;

grant execute on function public.set_updated_at() to authenticated;

-- 2. Enforce zero anon/public access & explicit authenticated grants on tables
alter table public.admin_profiles enable row level security;
revoke all on table public.admin_profiles from anon, public;
grant select on table public.admin_profiles to authenticated;

alter table public.posts enable row level security;
revoke all on table public.posts from anon, public;
grant select, insert, update, delete on table public.posts to authenticated;

alter table public.post_attachments enable row level security;
revoke all on table public.post_attachments from anon, public;
grant select, insert, update, delete on table public.post_attachments to authenticated;

alter table public.maintenance_items enable row level security;
revoke all on table public.maintenance_items from anon, public;
grant select, insert, update, delete on table public.maintenance_items to authenticated;

-- 3. Admin helper function (trimmed, case-insensitive JWT email match)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_profiles ap
    where ap.user_id = auth.uid()
      and lower(trim(ap.email)) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 4. Sync RLS policies across all private tables
drop policy if exists "admin_profiles_select_own" on public.admin_profiles;
create policy "admin_profiles_select_own"
on public.admin_profiles for select to authenticated
using (
  user_id = auth.uid()
  and lower(trim(email)) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
);

drop policy if exists "posts_admin_select" on public.posts;
drop policy if exists "posts_admin_all_select" on public.posts;
create policy "posts_admin_select" on public.posts for select to authenticated
using (public.is_admin() and owner_id = auth.uid());

drop policy if exists "posts_admin_insert" on public.posts;
drop policy if exists "posts_admin_all_insert" on public.posts;
create policy "posts_admin_insert" on public.posts for insert to authenticated
with check (public.is_admin() and owner_id = auth.uid());

drop policy if exists "posts_admin_update" on public.posts;
drop policy if exists "posts_admin_all_update" on public.posts;
create policy "posts_admin_update" on public.posts for update to authenticated
using (public.is_admin() and owner_id = auth.uid())
with check (public.is_admin() and owner_id = auth.uid());

drop policy if exists "posts_admin_delete" on public.posts;
drop policy if exists "posts_admin_all_delete" on public.posts;
create policy "posts_admin_delete" on public.posts for delete to authenticated
using (public.is_admin() and owner_id = auth.uid());

drop policy if exists "post_attachments_admin_select" on public.post_attachments;
create policy "post_attachments_admin_select" on public.post_attachments for select to authenticated
using (public.is_admin() and owner_id = auth.uid());

drop policy if exists "post_attachments_admin_insert" on public.post_attachments;
create policy "post_attachments_admin_insert" on public.post_attachments for insert to authenticated
with check (
  public.is_admin()
  and owner_id = auth.uid()
  and exists (
    select 1 from public.posts p
    where p.id = post_id and p.owner_id = auth.uid()
  )
);

drop policy if exists "post_attachments_admin_update" on public.post_attachments;
create policy "post_attachments_admin_update" on public.post_attachments for update to authenticated
using (public.is_admin() and owner_id = auth.uid())
with check (
  public.is_admin()
  and owner_id = auth.uid()
  and exists (
    select 1 from public.posts p
    where p.id = post_id and p.owner_id = auth.uid()
  )
);

drop policy if exists "post_attachments_admin_delete" on public.post_attachments;
create policy "post_attachments_admin_delete" on public.post_attachments for delete to authenticated
using (public.is_admin() and owner_id = auth.uid());

drop policy if exists "maintenance_admin_select" on public.maintenance_items;
create policy "maintenance_admin_select" on public.maintenance_items for select to authenticated
using (public.is_admin() and owner_id = auth.uid());

drop policy if exists "maintenance_admin_insert" on public.maintenance_items;
create policy "maintenance_admin_insert" on public.maintenance_items for insert to authenticated
with check (public.is_admin() and owner_id = auth.uid());

drop policy if exists "maintenance_admin_update" on public.maintenance_items;
create policy "maintenance_admin_update" on public.maintenance_items for update to authenticated
using (public.is_admin() and owner_id = auth.uid())
with check (public.is_admin() and owner_id = auth.uid());

drop policy if exists "maintenance_admin_delete" on public.maintenance_items;
create policy "maintenance_admin_delete" on public.maintenance_items for delete to authenticated
using (public.is_admin() and owner_id = auth.uid());

-- 5. Sync private Storage bucket RLS
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'studio-private-assets',
  'studio-private-assets',
  false,
  52428800,
  array[
    'application/pdf',
    'text/csv',
    'text/plain',
    'application/json',
    'application/vnd.apache.parquet',
    'application/octet-stream',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/zip',
    'image/png',
    'image/jpeg',
    'image/webp'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "studio_storage_admin_select" on storage.objects;
create policy "studio_storage_admin_select"
on storage.objects for select to authenticated
using (
  bucket_id = 'studio-private-assets'
  and public.is_admin()
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "studio_storage_admin_insert" on storage.objects;
create policy "studio_storage_admin_insert"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'studio-private-assets'
  and public.is_admin()
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "studio_storage_admin_update" on storage.objects;
create policy "studio_storage_admin_update"
on storage.objects for update to authenticated
using (
  bucket_id = 'studio-private-assets'
  and public.is_admin()
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'studio-private-assets'
  and public.is_admin()
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "studio_storage_admin_delete" on storage.objects;
create policy "studio_storage_admin_delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'studio-private-assets'
  and public.is_admin()
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- 6. Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
