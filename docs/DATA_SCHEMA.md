# DATA_SCHEMA.md

Skema PostgreSQL **Supabase**, kebijakan **Row Level Security (RLS)** untuk **admin tunggal (tanpa Sign Up)**, dan **private Storage bucket** bagi area privat `/studio`.

## Migrasi SQL (`supabase/migrations/0001_private_studio_schema.sql`)

```sql
create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$ begin new.updated_at = timezone('utc', now()); return new; end; $$;

create table if not exists public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.admin_profiles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$select exists ( select 1 from public.admin_profiles ap where ap.user_id = auth.uid() );$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create policy "admin_profiles_select_own"
on public.admin_profiles for select to authenticated
using (user_id = auth.uid());

do $$ begin if not exists (select 1 from pg_type where typname = 'post_kind') then create type public.post_kind as enum ('thought', 'research'); end if; if not exists (select 1 from pg_type where typname = 'portfolio_domain') then create type public.portfolio_domain as enum ('engineering', 'programmer', 'personal', 'general'); end if; if not exists (select 1 from pg_type where typname = 'post_status') then create type public.post_status as enum ('draft', 'archived', 'promoted'); end if; if not exists (select 1 from pg_type where typname = 'attachment_type') then create type public.attachment_type as enum ('pdf', 'dataset', 'embed_config', 'other'); end if; if not exists (select 1 from pg_type where typname = 'maintenance_status') then create type public.maintenance_status as enum ('active', 'frozen', 'planned', 'completed'); end if; end $$;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  slug text not null unique,
  kind public.post_kind not null default 'thought',
  domain public.portfolio_domain not null default 'general',
  status public.post_status not null default 'draft',
  summary text,
  body_mdx text not null default '',
  tags text[] not null default '{}',
  external_embeds jsonb not null default '[]'::jsonb,
  promoted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint external_embeds_is_array check (jsonb_typeof(external_embeds) = 'array')
);

create index if not exists idx_posts_owner_updated on public.posts (owner_id, updated_at desc);
create index if not exists idx_posts_tags_gin on public.posts using gin (tags);

drop trigger if exists trg_posts_set_updated_at on public.posts;
create trigger trg_posts_set_updated_at
before update on public.posts
for each row execute function public.set_updated_at();

alter table public.posts enable row level security;

create policy "posts_admin_all_select" on public.posts for select to authenticated
using (public.is_admin() and owner_id = auth.uid());
create policy "posts_admin_all_insert" on public.posts for insert to authenticated
with check (public.is_admin() and owner_id = auth.uid());
create policy "posts_admin_all_update" on public.posts for update to authenticated
using (public.is_admin() and owner_id = auth.uid())
with check (public.is_admin() and owner_id = auth.uid());
create policy "posts_admin_all_delete" on public.posts for delete to authenticated
using (public.is_admin() and owner_id = auth.uid());

create table if not exists public.post_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  attachment_type public.attachment_type not null,
  label text not null check (char_length(trim(label)) > 0),
  storage_bucket text not null default 'studio-private-assets',
  storage_path text,
  external_url text,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  sha256_hex text check (sha256_hex is null or sha256_hex ~ '^[0-9a-fA-F]{64}$'),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  constraint attachment_source_present check (
    (storage_path is not null and char_length(trim(storage_path)) > 0)
    or (external_url is not null and char_length(trim(external_url)) > 0)
  ),
  constraint attachment_metadata_is_object check (jsonb_typeof(metadata) = 'object')
);

create index if not exists idx_post_attachments_post_id on public.post_attachments (post_id);

alter table public.post_attachments enable row level security;

create policy "post_attachments_admin_select" on public.post_attachments for select to authenticated
using (public.is_admin() and owner_id = auth.uid());
create policy "post_attachments_admin_insert" on public.post_attachments for insert to authenticated
with check (
  public.is_admin() and owner_id = auth.uid()
  and exists (select 1 from public.posts p where p.id = post_id and p.owner_id = auth.uid())
);
create policy "post_attachments_admin_update" on public.post_attachments for update to authenticated
using (public.is_admin() and owner_id = auth.uid())
with check (public.is_admin() and owner_id = auth.uid());
create policy "post_attachments_admin_delete" on public.post_attachments for delete to authenticated
using (public.is_admin() and owner_id = auth.uid());

create table if not exists public.maintenance_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_name text not null check (char_length(trim(project_name)) > 0),
  project_slug text not null unique,
  domain public.portfolio_domain not null default 'programmer',
  status public.maintenance_status not null default 'active',
  current_phase text,
  next_milestone text,
  blocker_notes text,
  repo_url text,
  target_review_date date,
  priority smallint not null default 3 check (priority between 1 and 5),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_maintenance_owner_status on public.maintenance_items (owner_id, status, priority);

drop trigger if exists trg_maintenance_items_set_updated_at on public.maintenance_items;
create trigger trg_maintenance_items_set_updated_at
before update on public.maintenance_items
for each row execute function public.set_updated_at();

alter table public.maintenance_items enable row level security;

create policy "maintenance_admin_select" on public.maintenance_items for select to authenticated
using (public.is_admin() and owner_id = auth.uid());
create policy "maintenance_admin_insert" on public.maintenance_items for insert to authenticated
with check (public.is_admin() and owner_id = auth.uid());
create policy "maintenance_admin_update" on public.maintenance_items for update to authenticated
using (public.is_admin() and owner_id = auth.uid())
with check (public.is_admin() and owner_id = auth.uid());
create policy "maintenance_admin_delete" on public.maintenance_items for delete to authenticated
using (public.is_admin() and owner_id = auth.uid());