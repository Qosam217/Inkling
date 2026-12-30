# DATA_SCHEMA.md

Skema database PostgreSQL **Supabase**, kebijakan **Row Level Security (RLS)** khusus **admin tunggal (tanpa Sign Up)**, dan **private Storage bucket** untuk area privat `/studio`.

---

## 1. Prinsip Keamanan Data

1. **Zero Public DB Access:** Tidak ada tabel atau bucket yang dapat dibaca oleh role `anon`. Seluruh rute publik (`/`, `/engineering`, `/programmer`, `/personal`) tidak terhubung ke Supabase.
2. **Single Admin Verified Allowlist:** Fungsi helper `public.is_admin()` memverifikasi bahwa `auth.uid()` terdaftar di `public.admin_profiles` **dan** email terverifikasi pada JWT (`auth.jwt() ->> 'email'`) cocok dengan record admin (case-insensitive).
3. **RLS Wajib di Semua Tabel & Storage:** Setiap tabel (`admin_profiles`, `posts`, `post_attachments`, `maintenance_items`) dan `storage.objects` untuk bucket `studio-private-assets` mengaktifkan RLS dengan policy eksplisit untuk `SELECT`, `INSERT`, `UPDATE`, dan `DELETE`.
4. **No Self-Registration:** Fitur Sign Up wajib dimatikan di Supabase Auth sehingga tidak ada user lain yang dapat mendaftar.

---

## 2. Diagram Relasi (`erDiagram`)

```mermaid
erDiagram
    AUTH_USERS ||--o| ADMIN_PROFILES : "authorized as"
    AUTH_USERS ||--o{ POSTS : "owns"
    AUTH_USERS ||--o{ POST_ATTACHMENTS : "owns"
    AUTH_USERS ||--o{ MAINTENANCE_ITEMS : "owns"
    POSTS ||--o{ POST_ATTACHMENTS : "has"

    ADMIN_PROFILES {
        uuid user_id PK
        text email UK
        text display_name
        timestamptz created_at
    }

    POSTS {
        uuid id PK
        uuid owner_id FK
        text title
        text slug UK
        post_kind kind "thought | research"
        portfolio_domain domain "engineering | programmer | personal | general"
        post_status status "draft | archived | promoted"
        text summary
        text body_mdx
        text[] tags
        jsonb external_embeds
        timestamptz promoted_at
        timestamptz created_at
        timestamptz updated_at
    }

    POST_ATTACHMENTS {
        uuid id PK
        uuid post_id FK
        uuid owner_id FK
        attachment_type attachment_type "pdf | dataset | embed_config | other"
        text label
        text storage_bucket "studio-private-assets"
        text storage_path
        text external_url
        text mime_type
        bigint size_bytes
        text sha256_hex
        jsonb metadata
        timestamptz created_at
    }

    MAINTENANCE_ITEMS {
        uuid id PK
        uuid owner_id FK
        text project_name
        text project_slug UK
        portfolio_domain domain "engineering | programmer | personal | general"
        maintenance_status status "active | frozen | planned | completed"
        text current_phase
        text next_milestone
        text blocker_notes
        text repo_url
        date target_review_date
        smallint priority "1..5"
        timestamptz created_at
        timestamptz updated_at
    }
```

### Ringkasan Tabel
- **`public.admin_profiles`**: Daftar whitelist admin tunggal (normalnya tepat 1 baris).
- **`public.posts`**: Menyimpan catatan privat **pikiran (`thought`)** dan **penelitian (`research`)**, lengkap dengan tag, domain portofolio, dan array `external_embeds` tervalidasi.
- **`public.post_attachments`**: Metadata lampiran PDF, dataset, atau konfigurasi embed yang terikat ke `posts`. File biner wajib tersimpan di bucket privat `studio-private-assets`.
- **`public.maintenance_items`**: Pelacak privat proyek `active`, `frozen`, `planned`, dan `completed` beserta fase berjalan, milestone berikutnya, blocker, prioritas, dan tanggal tinjau ulang.

---

## 3. Migrasi SQL Lengkap (`supabase/migrations/0001_private_studio_schema.sql`)

```sql
-- ============================================================================
-- Private Studio Schema — Single Admin, Strict RLS & Private Storage Bucket
-- Target: Supabase PostgreSQL
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper trigger function: updated_at otomatis (UTC)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Admin Allowlist Table & Helper Function
-- ----------------------------------------------------------------------------
create table if not exists public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique check (char_length(trim(email)) > 0),
  display_name text,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.admin_profiles enable row level security;

-- Revoke seluruh hak akses anon/public secara eksplisit
revoke all on table public.admin_profiles from anon, public;
grant usage on schema public to authenticated;
grant select on table public.admin_profiles to authenticated;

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

drop policy if exists "admin_profiles_select_own" on public.admin_profiles;
create policy "admin_profiles_select_own"
on public.admin_profiles for select to authenticated
using (
  user_id = auth.uid()
  and lower(trim(email)) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
);

-- Tidak ada policy INSERT/UPDATE/DELETE untuk client; provisioning hanya via service role / SQL Editor.

-- ----------------------------------------------------------------------------
-- 2. Custom Enum Types
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'post_kind') then
    create type public.post_kind as enum ('thought', 'research');
  end if;

  if not exists (select 1 from pg_type where typname = 'portfolio_domain') then
    create type public.portfolio_domain as enum ('engineering', 'programmer', 'personal', 'general');
  end if;

  if not exists (select 1 from pg_type where typname = 'post_status') then
    create type public.post_status as enum ('draft', 'archived', 'promoted');
  end if;

  if not exists (select 1 from pg_type where typname = 'attachment_type') then
    create type public.attachment_type as enum ('pdf', 'dataset', 'embed_config', 'other');
  end if;

  if not exists (select 1 from pg_type where typname = 'maintenance_status') then
    create type public.maintenance_status as enum ('active', 'frozen', 'planned', 'completed');
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 3. Table: posts (thought & research — 100% privat)
-- ----------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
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
create index if not exists idx_posts_kind_domain_status on public.posts (kind, domain, status);
create index if not exists idx_posts_tags_gin on public.posts using gin (tags);

drop trigger if exists trg_posts_set_updated_at on public.posts;
create trigger trg_posts_set_updated_at
before update on public.posts
for each row execute function public.set_updated_at();

alter table public.posts enable row level security;
revoke all on table public.posts from anon, public;
grant select, insert, update, delete on table public.posts to authenticated;

drop policy if exists "posts_admin_select" on public.posts;
create policy "posts_admin_select" on public.posts for select to authenticated
using (public.is_admin() and owner_id = auth.uid());

drop policy if exists "posts_admin_insert" on public.posts;
create policy "posts_admin_insert" on public.posts for insert to authenticated
with check (public.is_admin() and owner_id = auth.uid());

drop policy if exists "posts_admin_update" on public.posts;
create policy "posts_admin_update" on public.posts for update to authenticated
using (public.is_admin() and owner_id = auth.uid())
with check (public.is_admin() and owner_id = auth.uid());

drop policy if exists "posts_admin_delete" on public.posts;
create policy "posts_admin_delete" on public.posts for delete to authenticated
using (public.is_admin() and owner_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 4. Table: post_attachments (PDF, dataset, metadata embed)
-- ----------------------------------------------------------------------------
create table if not exists public.post_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  attachment_type public.attachment_type not null,
  label text not null check (char_length(trim(label)) > 0),
  storage_bucket text not null default 'studio-private-assets' check (storage_bucket = 'studio-private-assets'),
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
  constraint attachment_external_url_https check (
    external_url is null or external_url ~ '^https://'
  ),
  constraint attachment_metadata_is_object check (jsonb_typeof(metadata) = 'object')
);

create index if not exists idx_post_attachments_post_id on public.post_attachments (post_id);
create index if not exists idx_post_attachments_owner_id on public.post_attachments (owner_id);

alter table public.post_attachments enable row level security;
revoke all on table public.post_attachments from anon, public;
grant select, insert, update, delete on table public.post_attachments to authenticated;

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

-- ----------------------------------------------------------------------------
-- 5. Table: maintenance_items (planning & maintenance privat)
-- ----------------------------------------------------------------------------
create table if not exists public.maintenance_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_name text not null check (char_length(trim(project_name)) > 0),
  project_slug text not null unique check (project_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  domain public.portfolio_domain not null default 'programmer',
  status public.maintenance_status not null default 'active',
  current_phase text,
  next_milestone text,
  blocker_notes text,
  repo_url text check (repo_url is null or repo_url ~ '^https://'),
  target_review_date date,
  priority smallint not null default 3 check (priority between 1 and 5),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_maintenance_owner_status
  on public.maintenance_items (owner_id, status, priority);

drop trigger if exists trg_maintenance_items_set_updated_at on public.maintenance_items;
create trigger trg_maintenance_items_set_updated_at
before update on public.maintenance_items
for each row execute function public.set_updated_at();

alter table public.maintenance_items enable row level security;
revoke all on table public.maintenance_items from anon, public;
grant select, insert, update, delete on table public.maintenance_items to authenticated;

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

-- ----------------------------------------------------------------------------
-- 6. Private Storage Bucket & storage.objects RLS
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'studio-private-assets',
  'studio-private-assets',
  false,
  52428800, -- 50 MiB limit per object
  array[
    'application/pdf',
    'text/csv',
    'text/plain',
    'application/json',
    'application/vnd.apache.parquet',
    'application/octet-stream', -- untuk dataset biner tertentu (.parquet/.h5/.npy), validasi ekstensi di server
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

-- Format path wajib: <owner_id>/<post_id>/<uuid>-<sanitized-filename>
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
```

---

## 4. Kontrak JSONB & Validasi Allowlist

### 4.1 `posts.external_embeds` (JSONB Array)
```json
[
  {
    "id": "embed-01",
    "title": "Distribusi Fluks Neutron (Simulasi)",
    "provider": "observable",
    "url": "https://observablehq.com/embed/@user/notebook-id?cells=chart",
    "height": 420,
    "caption": "Visualisasi referensi eksternal yang di-sandbox."
  }
]
```
**Aturan Validasi Server (`server/utils/embed-allowlist.ts`):**
- `url` wajib valid URL dengan protokol `https:`.
- `hostname` wajib persis sama (atau subdomain eksplisit yang diizinkan) dengan `STUDIO_EMBED_ALLOWLIST`.
- Contoh default allowlist yang direkomendasikan: `observablehq.com`, `public.tableau.com`, `plotly.com`, `www.youtube-nocookie.com`, `player.vimeo.com`, `www.desmos.com`, `www.geogebra.org`.
- `height` dibatasi pada rentang wajar `200..900` piksel.
- Di UI wajib dirender dengan `<iframe sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer" loading="lazy">`.

### 4.2 `post_attachments.metadata` (JSONB Object)
```json
{
  "original_filename": "mcnp_sensitivity_run04.csv",
  "extension": "csv",
  "rows": 12480,
  "columns": ["energy_mev", "flux", "rel_err"],
  "notes": "Dataset mentah hasil simulasi batch 04."
}
```
- `storage_path` wajib mengikuti pola `<owner_id>/<post_id>/<uuid>-<sanitized-filename>` (tanpa `..` atau karakter path berbahaya).
- Untuk `application/octet-stream`, server wajib memvalidasi ekstensi whitelist (`.parquet`, `.npy`, `.npz`, `.h5`, `.hdf5`, `.dat`).

---

## 5. Prosedur Provisioning Admin Tunggal & Verifikasi RLS

### Provisioning Awal
1. Buka **Supabase Dashboard -> Authentication -> Providers / Settings**:
   - Matikan **Allow new users to sign up**.
   - Aktifkan konfirmasi email (bila relevan) dan gunakan password kuat / MFA bila tersedia.
2. Buat 1 user admin secara manual di **Authentication -> Users -> Add User**.
3. Jalankan SQL seed di **SQL Editor** (ganti placeholder UUID & email):
   ```sql
   insert into public.admin_profiles (user_id, email, display_name)
   values ('<ADMIN_AUTH_USER_UUID>', '<admin@domain.com>', 'Qosam Imaduddin')
   on conflict (user_id) do nothing;
   ```
4. Pastikan `ADMIN_EMAIL` di `.env` / Vercel cocok persis dengan email tersebut.

### Checklist Verifikasi RLS (Wajib Sebelum Produksi)
- [ ] Query dengan role `anon` ke `posts`, `post_attachments`, `maintenance_items`, `admin_profiles` -> ditolak (`permission denied`) atau 0 baris.
- [ ] User `authenticated` yang **tidak** ada di `admin_profiles` -> `public.is_admin()` mengembalikan `false`, semua `SELECT` kosong & `INSERT`/`UPDATE`/`DELETE` ditolak.
- [ ] User `authenticated` yang ada di `admin_profiles` dengan email JWT berbeda -> `public.is_admin()` mengembalikan `false`.
- [ ] Akses publik tanpa Signed URL ke objek di bucket `studio-private-assets` -> HTTP `400`/`404`/`403` (tidak pernah dapat diakses publik).
- [ ] Signed URL yang sudah melewati TTL (`STUDIO_SIGNED_URL_TTL_SECONDS`, default 180 detik) -> akses ditolak / kedaluwarsa.
