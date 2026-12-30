# PROJECT_BLUEPRINT.md

Dokumen arsitektur kanonis untuk migrasi portofolio statis **Vue 3 + Vite (GitHub Pages)** menjadi platform multi-portofolio pribadi berbasis **Nuxt 4 (Vue 3 Hybrid SSR/Prerender)** di **Vercel**, dengan isolasi ketat antara **rute publik statis (Zero DB)** dan **area privat `/studio` (SSR + Auth Guard + Supabase)**.

---

## 1. Ringkasan & Hasil Audit Baseline

### Kondisi Repository Saat Ini (Pra-Migrasi)
| Aspek | Kondisi Audit |
| :--- | :--- |
| **Stack & Versi** | `portfolio` v`0.0.0`, `vue` `^3.5.48`, `@lucide/vue` `^1.95.0`, `vite` `^8.4.5`, `@vitejs/plugin-vue` `^6.1.2` |
| **Konfigurasi Build** | `vite.config.js` menggunakan `base: './'` untuk GitHub Pages |
| **Deployment Lama** | `.github/workflows/deploy.yml` (push ke `main` -> build `dist/` -> deploy GitHub Pages) |
| **Struktur Aplikasi** | Single-page app: `src/App.vue`, `src/main.js`, `src/data/portfolio.js`, `src/styles/main.css`, dan 5 komponen (`FloatingSidebar.vue`, `SummarySection.vue`, `TimelineSection.vue`, `ProjectsSection.vue`, `ProjectModal.vue`) |
| **Design System** | Warm Charcoal Neutral (`#111110` canvas, `#171715` surface, `#1e1e1b` elevated), aksen Muted Sage (`#8fb39a`), tipografi `Newsreader` + `Inter` + `IBM Plex Mono`, border hairline netral, dark mode editorial |
| **Aset Publik (`public/`)** | `favicon.svg`, `Qosam_Imaduddin_Resume.txt`, `images/portrait.jpg`, serta aset media template di `public/images/` dan `public/videos/` |
| **Dokumen Tata Kelola** | Dikonsolidasikan ke `docs/PROJECT_BLUEPRINT.md`, `docs/DATA_SCHEMA.md`, `docs/DEVELOPMENT_TASKLIST.md`, dan `.agents/rules/architecture-boundaries.md` |

### Temuan Teknis yang Diselesaikan Saat Migrasi
1. **Path Aset Relatif (`./`)**: `index.html` (`./favicon.svg`) dan `src/data/portfolio.js` (`./images/portrait.jpg`, `./Qosam_Imaduddin_Resume.txt`) diubah menjadi *root-relative* (`/favicon.svg`, `/images/portrait.jpg`, `/Qosam_Imaduddin_Resume.txt`) agar tidak rusak di sub-rute Nuxt (`/engineering`, `/programmer`, `/personal`).
2. **Array `projects` Kosong**: Di `src/data/portfolio.js`, array `projects` bernilai `[]` karena 4 item template dikomentari (`PulseGrid`, `Meridian CI`, `Vaultline`, `Kestrel Docs`).
3. **Aset Template Tersisa (~5.5 MB)**: File media sisa template (`pulsegrid`, `meridian-ci`, `vaultline`, `kestrel-docs` berformat `.jpg` dan `.mp4`) dibersihkan dari `public/images/` dan `public/videos/`.
4. **Anomali Data di `src/data/portfolio.js`**:
   - `edu-uni.tags` memiliki duplikat `'Process Engineering'` (dibersihkan).
   - `edu-sma.highlights` berisi `['']` (bullet kosong, dibersihkan menjadi `[]`).
   - `public/Qosam_Imaduddin_Resume.txt` hanya placeholder 168 byte (menunggu penggantian CV/PDF final dari pemilik).
5. **Rekonsiliasi Draf Dokumen**: Draf lama di `docs/` (termasuk opsi upsert ke tabel publik Supabase pada `docs/implementation_plan_private_github_activity_portfolio.md`) telah dihapus; detail skema JSON & anonimisasi GitHub disatukan di dokumen ini.
6. **Kompatibilitas SSR**: Akses langsung ke `window`/`document` pada `src/App.vue`, `ProjectsSection.vue`, dan `ProjectModal.vue` harus tetap dibatasi dalam lifecycle client (`onMounted`, `watch` client-side, atau guard `import.meta.client`).

---

## 2. Arsitektur Target (Nuxt 4 Hybrid SSR/Prerender di Vercel)

### Struktur Folder Target (Konvensi Nuxt 4 `app/`)
```text
.
├── .agents/
│   └── rules/
│       └── architecture-boundaries.md   # Aturan batas arsitektur ketat untuk agen
├── .github/
│   └── workflows/
│       └── github-activity.yml          # Cron 24 jam + workflow_dispatch
├── docs/
│   ├── PROJECT_BLUEPRINT.md             # Blueprint arsitektur kanonis
│   ├── DATA_SCHEMA.md                   # Skema PostgreSQL, RLS & Storage privat
│   └── DEVELOPMENT_TASKLIST.md          # Checklist Fase 0 s.d. Fase 6
├── app/
│   ├── app.vue                          # Shell root Nuxt
│   ├── assets/
│   │   └── css/
│   │       └── main.css                 # Design tokens editorial dari src/styles/main.css
│   ├── components/
│   │   ├── public/                      # Hanya membaca data statis & JSON publik
│   │   │   ├── FloatingSidebar.vue
│   │   │   ├── SummarySection.vue
│   │   │   ├── TimelineSection.vue
│   │   │   ├── ProjectsSection.vue
│   │   │   ├── ProjectModal.vue
│   │   │   └── GithubActivityWidget.vue
│   │   └── studio/                      # Khusus area privat terautentikasi
│   │       ├── PostEditor.vue
│   │       ├── AttachmentUploader.vue
│   │       ├── SandboxedEmbed.vue
│   │       └── MaintenanceBoard.vue
│   ├── data/
│   │   ├── hub.ts
│   │   ├── engineering.ts
│   │   ├── programmer.ts                # Migrasi dari src/data/portfolio.js
│   │   └── personal.ts
│   ├── layouts/
│   │   ├── default.vue                  # Layout publik ringan (Zero DB)
│   │   └── studio.vue                   # Layout privat + meta noindex, nofollow
│   └── pages/
│       ├── index.vue                    # Hub navigasi 3 portofolio (prerender)
│       ├── engineering.vue              # Portofolio Teknik Nuklir & Energi (prerender)
│       ├── programmer.vue               # Portofolio Software Eng + GitHub widget (prerender)
│       ├── personal.vue                 # Profil, bacaan, kreatif/3D + GitHub widget (prerender)
│       ├── login.vue                    # Form login admin tunggal (SSR, NO Sign Up)
│       └── studio/
│           ├── index.vue                # Ringkasan privat (SSR + guard)
│           ├── posts.vue                # CRUD thought & research + lampiran + embed
│           └── maintenance.vue          # Tracker proyek active/frozen/planned/completed
├── public/
│   ├── data/
│   │   └── github-activity.json         # Snapshot statistik GitHub teranonimisasi (statis)
│   ├── images/                          # Aset gambar publik (portrait.jpg, dll.)
│   ├── favicon.svg
│   ├── robots.txt                       # Disallow /login, /studio, /api
│   └── Qosam_Imaduddin_Resume.txt       # Placeholder (ganti dengan PDF final)
├── scripts/
│   └── fetch-github-activity.mjs        # Aggregator + anonimizer + atomic fallback
├── server/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login.post.ts            # Validasi kredensial -> set cookie HttpOnly
│   │   │   ├── logout.post.ts           # Hapus sesi & cookie
│   │   │   └── me.get.ts                # Status sesi admin (tanpa membocorkan token)
│   │   └── studio/
│   │       ├── posts/                   # CRUD posts & export markdown/static
│   │       ├── attachments/             # Upload + Signed URL berumur pendek
│   │       └── maintenance/             # CRUD maintenance_items
│   ├── middleware/
│   │   └── studio-auth.ts               # Guard wajib untuk /studio/** dan /api/studio/**
│   ├── routes/
│   │   └── sitemap.xml.get.ts           # Sitemap deterministik prerendered (4 rute publik)
│   └── utils/
│       ├── auth.ts                      # Manajemen cookie HttpOnly & verifikasi admin
│       ├── supabase.ts                  # Server-only Supabase clients
│       └── embed-allowlist.ts           # Validasi HTTPS & allowlist domain embed
├── supabase/
│   └── migrations/
│       └── 0001_private_studio_schema.sql
├── .env.example
├── nuxt.config.ts
└── tsconfig.json
```

### Matriks Rute & Batas Akses Ketat
| Jalur | Mode Render | Akses Supabase / DB | SEO & Indexing | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `prerender: true` (SSG) | **DILARANG** | Indexable, masuk `sitemap.xml` | Hub/landing page menuju 3 portofolio |
| `/engineering` | `prerender: true` (SSG) | **DILARANG** | Indexable, masuk `sitemap.xml` | Teknik Nuklir, simulasi Monte Carlo, analisis energi |
| `/programmer` | `prerender: true` (SSG) | **DILARANG** | Indexable, masuk `sitemap.xml` | Software engineering (.NET, Java, Node.js, local-first) + widget GitHub JSON |
| `/personal` | `prerender: true` (SSG) | **DILARANG** | Indexable, masuk `sitemap.xml` | Profil pribadi, catatan bacaan, kreatif/3D + widget GitHub JSON |
| `/sitemap.xml` | `prerender: true` (XML) | **DILARANG** | Whitelist 4 rute publik | Dihasilkan deterministik oleh `server/routes/sitemap.xml.get.ts` |
| `/login` | `ssr: true` | Auth login saja | `noindex, nofollow` | Form login admin tunggal (**TANPA Sign Up / Register**) |
| `/studio` | `ssr: true` + Server Guard | Ya (RLS admin) | `noindex, nofollow` | Dashboard privat pemilik |
| `/studio/posts` | `ssr: true` + Server Guard | Ya (RLS admin) | `noindex, nofollow` | Catatan `thought` & `research`, PDF/dataset, embed sandbox |
| `/studio/maintenance` | `ssr: true` + Server Guard | Ya (RLS admin) | `noindex, nofollow` | Planning & maintenance proyek (`active`/`frozen`/`planned`/`completed`) |
| `/api/auth/**` | Dynamic Server Route | Auth server-side | `X-Robots-Tag: noindex, nofollow` | `login`, `logout`, `me` (tanpa endpoint register) |
| `/api/studio/**` | Dynamic Server Route + Guard | Ya (Admin session) | `X-Robots-Tag: noindex, nofollow` | CRUD privat & penerbitan Signed URL berumur pendek |

---

## 3. Konfigurasi `nuxt.config.ts` (`routeRules`, `runtimeConfig`, SEO Isolation)

```ts
// nuxt.config.ts (referensi kanonis)
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],

  nitro: {
    preset: process.env.NITRO_PRESET || (process.env.VERCEL ? 'vercel' : undefined),
    prerender: {
      crawlLinks: false,
      routes: ['/', '/engineering', '/programmer', '/personal', '/sitemap.xml'],
      ignore: ['/login', '/studio', '/studio/**', '/api/**'],
    },
  },

  routeRules: {
    // Rute publik — murni statis (HTML prerendered, zero DB)
    '/': { prerender: true },
    '/engineering': { prerender: true },
    '/programmer': { prerender: true },
    '/personal': { prerender: true },
    '/sitemap.xml': { prerender: true },

    // Rute privat — SSR dinamis & anti-indexing
    '/login': {
      ssr: true,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'no-store',
      },
    },
    '/studio': {
      ssr: true,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'no-store',
      },
    },
    '/studio/**': {
      ssr: true,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'no-store',
      },
    },
    '/api/**': {
      cors: false,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'no-store',
      },
    },
  },

  // Pemisahan secret: JANGAN pernah taruh SERVICE_ROLE_KEY atau token di runtimeConfig.public
  runtimeConfig: {
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    adminEmail: process.env.ADMIN_EMAIL || '',
    studioSignedUrlTtlSeconds: Number(process.env.STUDIO_SIGNED_URL_TTL_SECONDS || 180),
    studioEmbedAllowlist: process.env.STUDIO_EMBED_ALLOWLIST || '',
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://example.com',
      githubUsername: process.env.NUXT_PUBLIC_GITHUB_USERNAME || 'Qosam217',
    },
  },
})
```

Sitemap deterministik di `server/routes/sitemap.xml.get.ts` hanya memancarkan 4 rute publik (`/`, `/engineering`, `/programmer`, `/personal`) menggunakan `runtimeConfig.public.siteUrl` dan di-prerender saat build.

`public/robots.txt`:
```text
User-agent: *
Allow: /
Allow: /engineering
Allow: /programmer
Allow: /personal
Disallow: /login
Disallow: /studio
Disallow: /api
```

---

## 4. Pipeline GitHub Activity (24 Jam, Zero DB on Public)

```text
GitHub Actions (.github/workflows/github-activity.yml)
  schedule: cron "0 0 * * *"  (+ workflow_dispatch manual)
        │  memakai GitHub Secrets: GH_STATS_TOKEN, EXCLUDED_ORGS,
        │  EXCLUDED_REPOS, REPO_CATEGORY_MAP
        ▼
Aggregator & Anonymizer Script (GraphQL API -> Qosam217)
  - Buang: nama repo privat, URL repo, commit message, branch, daftar file
  - Simpan: total kontribusi, streak, rasio hari aktif, calendar harian,
            distribusi kategori domain & breakdown tipe aktivitas
        │
        ▼  validasi skema + tulis atomik
  [sukses?] ──Ya──► update public/data/github-activity.json -> commit & push
        │
       Tidak (API error / rate-limit / JSON invalid)
        ▼
  Pertahankan file public/data/github-activity.json sebelumnya (exit 0 + warning log)
        │
        ▼
/programmer & /personal (Prerendered) -> membaca aset statis /data/github-activity.json
```

### Skema JSON Teranonimisasi (`public/data/github-activity.json`)
```json
{
  "last_updated": "2026-12-30T00:00:00Z",
  "summary": {
    "total_contributions_last_365d": 842,
    "current_streak_days": 14,
    "longest_streak_days": 38,
    "active_days_ratio": 0.68
  },
  "daily_contributions": [
    { "date": "2026-01-01", "count": 4, "level": 2 },
    { "date": "2026-01-02", "count": 0, "level": 0 }
  ],
  "domain_distribution": [
    { "category": "Web & Fullstack", "percentage": 45 },
    { "category": "Data & Python", "percentage": 30 },
    { "category": "Game Dev", "percentage": 15 },
    { "category": "Tools & Automation", "percentage": 10 }
  ],
  "activity_breakdown": {
    "commits": 710,
    "pull_requests": 84,
    "issues": 32,
    "code_reviews": 16
  }
}
```

### Aturan Anonimisasi & Fallback
- **Dibuang sebelum disimpan:** nama repositori privat, URL repo, *commit message*, nama *branch*, daftar file yang diubah, serta seluruh repo/organisasi pada `EXCLUDED_ORGS` / `EXCLUDED_REPOS`.
- **Disimpan:** metrik agregat harian, streak, distribusi tipe aktivitas, dan persentase berdasarkan kategori domain dari `REPO_CATEGORY_MAP` (fallback: `"Other Personal Projects"`).
- **Fallback:** Skrip memvalidasi JSON ke file temporer sebelum menimpa `public/data/github-activity.json`. Jika fetch API gagal, file lama tetap dipertahankan agar halaman `/programmer` dan `/personal` tidak kosong.
- **Widget UI (`GithubActivityWidget.vue`):** Menampilkan KPI cards, contribution heatmap, breakdown aktivitas, fokus domain, dan badge transparansi *"Aggregated from public & anonymized private personal repositories"*. Hanya membaca `/data/github-activity.json` (Zero DB).

---

## 5. Keamanan, Auth Admin Tunggal & Sandbox Embed

### 5.1 Autentikasi Admin Tunggal (Zero Self-Registration)
- Self-registration / Sign Up **dimatikan** di dashboard Supabase Auth (*Disable new user signups*).
- Akun admin tunggal di-provision manual dan didaftarkan di tabel `public.admin_profiles` (`user_id` + `email`).
- Halaman `/login` hanya memuat form login (`email` + `password`). Tidak ada rute `/register`, `/signup`, tombol daftar, atau endpoint registrasi di server.
- Saat login berhasil di `POST /api/auth/login`, server menyimpan token sesi Supabase ke cookie dengan atribut:
  - `HttpOnly: true` (tidak dapat dibaca JavaScript client)
  - `SameSite: 'lax'`
  - `Secure: process.env.NODE_ENV === 'production'`
  - `Path: '/'`
- `server/middleware/studio-auth.ts` mencegat setiap request ke `/studio`, `/studio/**`, dan `/api/studio/**`:
  - Memverifikasi sesi cookie + kecocokan admin terhadap `admin_profiles` / `ADMIN_EMAIL` + refresh token bila kedaluwarsa.
  - Mengembalikan `401 Unauthorized` (atau `403 Forbidden` jika bukan admin) untuk `/api/studio/**`.
  - Melakukan redirect `302` ke `/login` untuk `/studio/**`.
- Semua proteksi wajib aktif di server **dan** diperkuat RLS di PostgreSQL Supabase (defense-in-depth).

### 5.2 Private Storage & Short-Lived Signed URL
- Seluruh lampiran PDF dan dataset disimpan pada bucket privat `studio-private-assets` (`public = false`).
- Format object path: `<owner_id>/<post_id>/<uuid>-<sanitized-filename>`.
- Akses unduh/pratinjau hanya melalui endpoint server `GET /api/studio/attachments/:id/signed-url` yang:
  1. Memverifikasi sesi admin.
  2. Memastikan record lampiran dimiliki admin.
  3. Menerbitkan Signed URL berumur pendek (default `180` detik, rentang aman `60–300` detik).

### 5.3 Sandbox Embed Visualisasi Eksternal
- URL embed disimpan pada kolom `posts.external_embeds` (JSONB array) dan divalidasi di server (`server/utils/embed-allowlist.ts`) saat simpan dan render:
  - Wajib protokol `https:`.
  - Hostname wajib cocok dengan allowlist domain terkonfigurasi (`STUDIO_EMBED_ALLOWLIST`, contoh: `observablehq.com`, `public.tableau.com`, `plotly.com`, `www.youtube-nocookie.com`, `player.vimeo.com`, `www.desmos.com`, `www.geogebra.org`).
  - Tolak `javascript:`, `data:`, `http:`, dan wildcard domain sembarangan.
- Rendering wajib memakai:
  ```html
  <iframe
    :src="validatedUrl"
    sandbox="allow-scripts allow-same-origin"
    referrerpolicy="no-referrer"
    loading="lazy"
    allow="fullscreen"
  />
  ```
  (Catatan: jangan menambahkan `allow-top-navigation` atau `allow-popups-to-escape-sandbox`.)

---

## 6. Alur Promosi Konten Manual (Private -> Public)

1. Pemilik menulis draf `thought` / `research`, mengunggah PDF/dataset privat, dan mengelola item `maintenance_items` di `/studio`.
2. Seluruh data tersebut **100% privat** dan tidak pernah terekspos oleh endpoint publik mana pun.
3. Jika sebuah tulisan ingin dipublikasikan ke `/engineering`, `/programmer`, atau `/personal`:
   - Pemilik meninjau dan menyalin/mengekspor konten secara manual ke file statis di `app/data/` (serta memindahkan aset yang memang boleh publik ke `public/`).
   - Opsional: menandai status record di `/studio` menjadi `promoted` (`promoted_at = now()`) hanya sebagai catatan internal.
   - Commit & deploy statis baru ke Vercel.

---

## 7. Kontrak Variabel Lingkungan (`.env.example`)

| Variabel | Scope | Wajib | Keterangan |
| :--- | :--- | :--- | :--- |
| `SUPABASE_URL` | Server-only | Ya (Area Privat) | URL proyek Supabase (`https://<ref>.supabase.co`) |
| `SUPABASE_ANON_KEY` | Server-only | Ya (Area Privat) | Anon/publishable key untuk auth sesi server & RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only Rahasia** | Ya (Hanya bila perlu operasi admin/bucket) | **DILARANG** masuk ke `runtimeConfig.public` atau bundle client |
| `ADMIN_EMAIL` | Server-only | Ya | Email admin tunggal yang diizinkan masuk `/studio` |
| `STUDIO_SIGNED_URL_TTL_SECONDS` | Server-only | Opsional (default `180`) | Masa berlaku Signed URL dalam detik (`60–300`) |
| `STUDIO_EMBED_ALLOWLIST` | Server-only | Opsional | Daftar hostname HTTPS terpisah koma untuk embed visualisasi |
| `NUXT_PUBLIC_SITE_URL` | Public | Ya | URL kanonis deployment Vercel untuk `sitemap.xml` & metadata |
| `NUXT_PUBLIC_GITHUB_USERNAME` | Public | Opsional (default `Qosam217`) | Username GitHub untuk label/link widget publik |

**GitHub Actions Secrets (bukan di Vercel / `.env`):**
- `GH_STATS_TOKEN`: Fine-grained PAT read-only (scope minimal kontribusi akun pribadi).
- `EXCLUDED_ORGS`: Daftar organisasi/kantor yang dikecualikan dari statistik (opsional).
- `EXCLUDED_REPOS`: Daftar repositori sensitif yang dikecualikan (opsional).
- `REPO_CATEGORY_MAP`: JSON pemetaan repo privat ke kategori umum (opsional).

---

## 8. Strategi Migrasi dari GitHub Pages ke Vercel

1. **Siapkan Fondasi Nuxt 4 Paralel** pada Fase 0–1 dan verifikasi bahwa `npm run build` menghasilkan HTML statis untuk 4 rute publik + `sitemap.xml` serta server handler Nitro (`NITRO_PRESET=vercel` / otomatis saat `VERCEL=1`) untuk rute privat.
2. **Konfigurasi Environment Variables di Vercel** sesuai `.env.example` (bedakan `Preview` vs `Production`, pastikan `SUPABASE_SERVICE_ROLE_KEY` tidak pernah berprefiks `NUXT_PUBLIC_`).
3. **Cutover Pipeline GitHub Actions:**
   - Tambahkan `.github/workflows/github-activity.yml` (`cron: "0 0 * * *"` + `workflow_dispatch`).
   - Nonaktifkan/hapus `.github/workflows/deploy.yml` (GitHub Pages) setelah Vercel terverifikasi aktif agar tidak ada deployment ganda.
4. **Verifikasi Pasca-Deploy:**
   - Cek akses langsung tanpa login ke `/studio`, `/studio/posts`, `/studio/maintenance` -> redirect ke `/login`.
   - Cek akses tanpa login ke `/api/studio/**` -> `401`.
   - Cek `curl -I` rute privat memuat `X-Robots-Tag: noindex, nofollow, noarchive`.
   - Cek `sitemap.xml` hanya memuat `/`, `/engineering`, `/programmer`, `/personal`.
   - Cek bundle client hasil build tidak mengandung `SUPABASE_SERVICE_ROLE_KEY` atau SDK Supabase pada rute publik.
