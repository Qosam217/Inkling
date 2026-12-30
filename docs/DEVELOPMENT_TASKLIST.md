# DEVELOPMENT_TASKLIST.md

Rencana kerja bertahap dari fondasi hingga produksi Vercel (Nuxt 4 `app/` directory). Setiap fase memiliki kriteria **Definition of Done (DoD)** yang jelas sebelum lanjut ke fase berikutnya.

---

- [x] **Fase 0 — Audit, Pembersihan & Fondasi Nuxt 4 + Vercel**
  - [x] Rekonsiliasi dan pindahkan dokumentasi kanonis ke `docs/` (`PROJECT_BLUEPRINT.md`, `DATA_SCHEMA.md`, `DEVELOPMENT_TASKLIST.md`), hapus draf lama dan duplikat `.agents/rules/architecture_boundaries.md`.
  - [x] Bersihkan aset sisa template (~5.5 MB `pulsegrid`, `meridian-ci`, `vaultline`, `kestrel-docs` di `public/images/` dan `public/videos/`).
  - [x] Rapikan temuan awal di `src/data/portfolio.js`: hapus duplikat tag `'Process Engineering'` pada `edu-uni`, bersihkan bullet kosong `['']` pada `edu-sma`. *(Catatan: `public/Qosam_Imaduddin_Resume.txt` masih placeholder — ganti dengan PDF final saat tersedia.)*
  - [x] Inisialisasi Nuxt 4 + TypeScript + `@lucide/vue` (sesuaikan `package.json`, `tsconfig.json`, hapus `index.html` dan `vite.config.js` GitHub Pages).
  - [x] Konfigurasikan `nuxt.config.ts`: Nitro preset Vercel (`NITRO_PRESET` / `VERCEL`), `routeRules` (`prerender: true` untuk `/`, `/engineering`, `/programmer`, `/personal`, `/sitemap.xml`; `ssr: true` + `X-Robots-Tag: noindex, nofollow, noarchive` + `Cache-Control: no-store` untuk `/login`, `/studio`, `/studio/**`, `/api/**`), serta pemisahan `runtimeConfig`.
  - [x] Buat `.env.example` (tanpa secret nyata), `public/robots.txt`, dan `server/routes/sitemap.xml.get.ts` (hanya 4 rute publik).
  - [x] Porting token visual & stylesheet editorial dari `src/styles/main.css` ke `app/assets/css/main.css` dan buat scaffold halaman minimal (`app/app.vue`, `app/layouts/default.vue`, `app/pages/{index,engineering,programmer,personal,login}.vue`).
  - **DoD Fase 0:** `npm run typecheck` dan `npm run build` lulus (exit 0); `sitemap.xml` & `.vercel/output/config.json` sesuai spesifikasi. *(Catatan Windows lokal: `NITRO_PRESET=vercel` berhenti pada langkah symlink `login.func -> __fallback.func` karena izin symlink non-admin Windows setelah selesai menulis `.vercel/output/config.json` dan `.vercel/output/static/`; akan berjalan penuh di Vercel Linux CI.)*

- [ ] **Fase 1 — Migrasi 3 Portofolio Publik Statis (Zero DB)**
  - [ ] Bangun `app/layouts/default.vue` dan halaman hub `app/pages/index.vue` yang mengarahkan pengunjung ke `/engineering`, `/programmer`, dan `/personal`.
  - [ ] Bangun `app/pages/engineering.vue` + `app/data/engineering.ts` (Teknik Nuklir, simulasi Monte Carlo, analisis/visualisasi energi).
  - [ ] Migrasikan portofolio saat ini ke `app/pages/programmer.vue` + `app/data/programmer.ts` (.NET, Java, Node.js, local-first/web architecture), ubah seluruh path `./` menjadi `/`, dan pastikan komponen SSR-safe (`FloatingSidebar`, `SummarySection`, `TimelineSection`, `ProjectsSection`, `ProjectModal` di `app/components/public/`).
  - [ ] Bangun `app/pages/personal.vue` + `app/data/personal.ts` (profil pribadi, catatan bacaan, proyek kreatif/3D).
  - [ ] Pastikan tidak ada satu pun impor `@supabase/*` atau fetch ke `/api/studio/**` di seluruh rute dan komponen publik.
  - **DoD Fase 1:** Keempat rute publik ter-prerender sebagai HTML statis dengan seluruh aset gambar/font tampil normal dan 0 koneksi DB/Supabase.

- [ ] **Fase 2 — GitHub Activity Pipeline (GitHub Actions 24 Jam)**
  - [ ] Buat skrip aggregator & anonimizer (`scripts/fetch-github-activity.mjs` atau `.py`) untuk akun `Qosam217` melalui GitHub GraphQL API dengan filter `EXCLUDED_ORGS`, `EXCLUDED_REPOS`, dan `REPO_CATEGORY_MAP`.
  - [ ] Pastikan sanitasi ketat: buang nama repo privat, URL repo, commit message, nama branch, dan daftar file yang diubah.
  - [ ] Terapkan validasi skema JSON + penulisan atomik + fallback mempertahankan `public/data/github-activity.json` lama apabila API gagal/rate-limit.
  - [ ] Seed snapshot awal `public/data/github-activity.json`.
  - [ ] Buat workflow `.github/workflows/github-activity.yml` (`cron: "0 0 * * *"` + `workflow_dispatch`) yang commit & push hanya jika file JSON berubah.
  - [ ] Bangun `app/components/public/GithubActivityWidget.vue` (KPI cards, contribution heatmap, breakdown aktivitas, fokus domain, label transparansi) dan pasang di `/programmer` dan `/personal`.
  - **DoD Fase 2:** Workflow berhasil dijalankan manual via `workflow_dispatch`, fallback teruji saat simulasi kegagalan fetch, dan widget merender murni dari `/data/github-activity.json`.

- [ ] **Fase 3 — Supabase Schema, Auth Admin Tunggal & Server Guard SSR**
  - [ ] Terapkan migrasi `supabase/migrations/0001_private_studio_schema.sql` (tabel `admin_profiles`, `posts`, `post_attachments`, `maintenance_items`, RLS ketat, serta bucket privat `studio-private-assets` + RLS `storage.objects`).
  - [ ] Matikan self-registration / Sign Up di dashboard Supabase Auth dan seed 1 akun admin ke `public.admin_profiles`.
  - [ ] Bangun `server/utils/supabase.ts` dan `server/utils/auth.ts` dengan cookie sesi `HttpOnly`, `SameSite=Lax`, `Secure` (production).
  - [ ] Implementasi server routes `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` (tanpa endpoint register).
  - [ ] Implementasi `server/middleware/studio-auth.ts` yang memproteksi `/studio/**` (redirect ke `/login`) dan `/api/studio/**` (`401`/`403`).
  - [ ] Lengkapi `app/pages/login.vue` (hanya form login, **tanpa tombol/link Sign Up**) dan bangun `app/layouts/studio.vue` dengan meta `noindex, nofollow`.
  - **DoD Fase 3:** Akses `/studio` tanpa login redirect ke `/login`, `/api/studio/**` mengembalikan `401`, login admin tunggal berhasil menyimpan cookie `HttpOnly` dan membuka `/studio`.

- [ ] **Fase 4 — Studio: Postingan (`thought`/`research`), Lampiran Privat & Embed Sandbox**
  - [ ] Bangun API CRUD `/api/studio/posts` (filter `kind`, `domain`, `status`, tag, pencarian).
  - [ ] Bangun UI `app/pages/studio/posts.vue` & `app/components/studio/PostEditor.vue` untuk menulis/mengedit catatan `thought` dan `research`.
  - [ ] Bangun endpoint upload ke bucket privat `studio-private-assets` (path `<owner_id>/<post_id>/<uuid>-<filename>`, validasi MIME/ekstensi & ukuran) dan endpoint `GET /api/studio/attachments/:id/signed-url` (TTL pendek 60–300 detik).
  - [ ] Bangun `server/utils/embed-allowlist.ts` dan `app/components/studio/SandboxedEmbed.vue` (HTTPS wajib, allowlist domain, `<iframe sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer">`).
  - [ ] Tambahkan tombol helper export manual (salin Markdown/JSON) untuk memudahkan promosi manual dari privat ke konten statis publik + penandaan `status = 'promoted'`.
  - **DoD Fase 4:** Postingan tersimpan privat di Supabase, PDF/dataset hanya dapat diunduh via Signed URL sementara, dan embed di luar allowlist ditolak oleh server.

- [ ] **Fase 5 — Studio: Maintenance Tracker**
  - [ ] Bangun API CRUD `/api/studio/maintenance` (`active`, `frozen`, `planned`, `completed`, prioritas 1–5, fase berjalan, next milestone, blocker notes, target review date).
  - [ ] Bangun UI `app/pages/studio/maintenance.vue` & `app/components/studio/MaintenanceBoard.vue` untuk memantau status proyek aktif/frozen/planned secara privat.
  - [ ] Verifikasi tidak ada route/JSON publik yang membaca tabel `maintenance_items`.
  - **DoD Fase 5:** Seluruh fitur CRUD & filter status maintenance tracker berfungsi di `/studio/maintenance` dan tertutup rapat untuk non-admin.

- [ ] **Fase 6 — QA Keamanan, Audit SEO/Prerender & Deploy Vercel**
  - [ ] Uji keamanan auth: akses `/studio/**` tanpa cookie -> redirect `/login`; akses `/api/studio/**` tanpa cookie -> `401`; verifikasi tidak ada halaman `/signup` atau `/register`.
  - [ ] Uji RLS Supabase: query dengan `anon` dan user non-admin ditolak/0 baris; objek Storage tidak bisa diakses tanpa Signed URL; Signed URL kedaluwarsa ditolak.
  - [ ] Audit bundle client hasil build (`npm run build`): pastikan `SUPABASE_SERVICE_ROLE_KEY`, `GH_STATS_TOKEN`, dan SDK Supabase tidak ada pada bundle rute publik.
  - [ ] Audit SEO: pastikan header/meta `X-Robots-Tag: noindex, nofollow` aktif pada `/login`, `/studio/**`, `/api/**`, dan `sitemap.xml` hanya memuat `/`, `/engineering`, `/programmer`, `/personal`.
  - [ ] Nonaktifkan/hapus `.github/workflows/deploy.yml` (GitHub Pages lama).
  - [ ] Konfigurasi environment variables di Vercel, deploy ke production, dan lakukan smoke test menyeluruh (navigasi 4 rute publik, widget GitHub JSON, login/logout admin, CRUD post/lampiran/embed/maintenance).
  - **DoD Fase 6:** Production berjalan di Vercel tanpa error, seluruh gate keamanan dan pemisahan publik/privat lulus verifikasi.
