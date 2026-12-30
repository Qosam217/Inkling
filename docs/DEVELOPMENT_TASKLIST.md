# DEVELOPMENT_TASKLIST.md

Rencana kerja bertahap dari fondasi hingga produksi Vercel (Nuxt 4 `app/` directory). Setiap fase memiliki kriteria **Definition of Done (DoD)** yang jelas.

---

- [x] **Fase 0 — Audit, Pembersihan & Fondasi Nuxt 4 + Vercel**
  - [x] Rekonsiliasi dan pindahkan dokumentasi kanonis ke `docs/` (`PROJECT_BLUEPRINT.md`, `DATA_SCHEMA.md`, `DEVELOPMENT_TASKLIST.md`), hapus draf lama dan duplikat `.agents/rules/architecture_boundaries.md`.
  - [x] Bersihkan aset sisa template (~5.5 MB `pulsegrid`, `meridian-ci`, `vaultline`, `kestrel-docs` di `public/images/` dan `public/videos/`).
  - [x] Rapikan temuan awal di `src/data/portfolio.js`: hapus duplikat tag `'Process Engineering'` pada `edu-uni`, bersihkan bullet kosong `['']` pada `edu-sma`. *(Catatan: `public/Qosam_Imaduddin_Resume.txt` masih placeholder — ganti dengan PDF final saat tersedia.)*
  - [x] Inisialisasi Nuxt 4 + TypeScript + `@lucide/vue` (sesuaikan `package.json`, `tsconfig.json`, hapus `index.html` dan `vite.config.js` GitHub Pages).
  - [x] Konfigurasikan `nuxt.config.ts`: Nitro preset Vercel (`NITRO_PRESET` / `VERCEL`), `routeRules` (`prerender: true` untuk `/`, `/engineering`, `/programmer`, `/personal`, `/sitemap.xml`; `ssr: true` + `X-Robots-Tag: noindex, nofollow, noarchive` + `Cache-Control: no-store` untuk `/login`, `/studio`, `/studio/**`, `/api/**`), serta pemisahan `runtimeConfig`.
  - [x] Buat `.env.example` (tanpa secret nyata), `public/robots.txt`, dan `server/routes/sitemap.xml.get.ts` (hanya 4 rute publik).
  - [x] Porting token visual & stylesheet editorial dari `src/styles/main.css` ke `app/assets/css/main.css` dan buat scaffold halaman minimal.
  - **DoD Fase 0:** `npm run typecheck` dan `npm run build` lulus (exit 0); `sitemap.xml` & `.vercel/output/config.json` sesuai spesifikasi.

- [x] **Fase 1 — Migrasi 3 Portofolio Publik Statis (Zero DB)**
  - [x] Bangun `app/layouts/default.vue` (`PortfolioTopNav.vue`) dan halaman hub `app/pages/index.vue` menuju `/engineering`, `/programmer`, dan `/personal`.
  - [x] Bangun `app/pages/engineering.vue` + `app/data/engineering.ts` (Teknik Nuklir, simulasi Monte Carlo, thermal hydraulics, analisis energi).
  - [x] Migrasikan portofolio lama ke `app/pages/programmer.vue` + `app/data/programmer.ts` (.NET, Java, Node.js, local-first/web architecture), path root-relative `/`, dan komponen SSR-safe di `app/components/public/` (`FloatingSidebar`, `SummarySection`, `TimelineSection`, `ProjectsSection`, `ProjectModal`). Hapus direktori `src/` lama.
  - [x] Bangun `app/pages/personal.vue` + `app/data/personal.ts` (profil pribadi, catatan bacaan, proyek kreatif/3D).
  - [x] Verifikasi 0 impor `@supabase/*` dan 0 referensi `/api/studio` di seluruh rute dan komponen publik.
  - **DoD Fase 1:** Keempat rute publik ter-prerender sebagai HTML statis tanpa koneksi DB/Supabase.

- [x] **Fase 2 — GitHub Activity Pipeline (GitHub Actions 24 Jam)** *(code selesai; menunggu Secrets & run pertama di GitHub)*
  - [x] Buat skrip aggregator & anonimizer `scripts/fetch-github-activity.mjs` (GraphQL `Qosam217`, filter `EXCLUDED_ORGS`, `EXCLUDED_REPOS`, `REPO_CATEGORY_MAP`).
  - [x] Sanitasi ketat: buang nama repo privat, URL repo, commit message, nama branch, daftar file.
  - [x] Validasi skema JSON + penulisan atomik (`.tmp` -> rename) + fallback mempertahankan `public/data/github-activity.json` lama saat error / tanpa token.
  - [x] Seed snapshot baseline `public/data/github-activity.json` (365 hari, `is_fallback_seed: true`).
  - [x] Buat workflow `.github/workflows/github-activity.yml` (`cron: "0 0 * * *"` + `workflow_dispatch`).
  - [x] Bangun `app/components/public/GithubActivityWidget.vue` dan pasang di `/programmer` dan `/personal`.
  - [ ] *(Tindakan eksternal pemilik)* Isi GitHub Actions Secret `GH_STATS_TOKEN` (opsional `EXCLUDED_ORGS`, `EXCLUDED_REPOS`, `REPO_CATEGORY_MAP`) lalu jalankan `workflow_dispatch` pertama.
  - **DoD Fase 2:** Unit test anonimisasi & uji fallback lulus; widget membaca murni dari `/data/github-activity.json`.

- [x] **Fase 3 — Supabase Schema, Auth Admin Tunggal & Server Guard SSR** *(code & SQL siap; menunggu eksekusi di dashboard Supabase)*
  - [x] Siapkan file migrasi `supabase/migrations/0001_private_studio_schema.sql` (`admin_profiles`, `posts`, `post_attachments`, `maintenance_items`, `is_admin()`, RLS ketat, bucket privat `studio-private-assets` + RLS `storage.objects`).
  - [ ] *(Tindakan eksternal pemilik)* Jalankan migrasi SQL di Supabase, matikan Sign Up di Supabase Auth, buat 1 user admin, dan seed `public.admin_profiles`.
  - [x] Bangun `server/utils/supabase.ts` dan `server/utils/auth.ts` (cookie `HttpOnly`, `SameSite=Lax`, `Secure` di production, refresh session & verifikasi allowlist `admin_profiles`).
  - [x] Implementasi `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` (tanpa endpoint register).
  - [x] Implementasi `server/middleware/studio-auth.ts` (redirect `302 -> /login` untuk `/studio/**`, `401` untuk `/api/studio/**`, header `X-Robots-Tag: noindex, nofollow, noarchive` + `Cache-Control: no-store`).
  - [x] Bangun form login `app/pages/login.vue` (**tanpa Sign Up**), `app/layouts/studio.vue`, dan `app/pages/studio/index.vue`.
  - **DoD Fase 3:** Live probe membuktikan `/studio/**` -> `302 /login`, `/api/studio/**` -> `401`, `/signup` & `/register` -> `404`.

- [x] **Fase 4 — Studio: Postingan (`thought`/`research`), Lampiran Privat & Embed Sandbox**
  - [x] Bangun API CRUD `/api/studio/posts` (`index.get`, `index.post`, `[id].get`, `[id].patch`, `[id].delete`).
  - [x] Bangun UI `app/pages/studio/posts.vue` & `app/components/studio/PostEditor.vue`.
  - [x] Bangun `server/utils/attachments.ts`, upload multipart `POST /api/studio/posts/[id]/attachments`, delete `DELETE /api/studio/attachments/[id]`, dan endpoint `GET /api/studio/attachments/[id]/signed-url` (TTL `60–300` detik), serta UI `AttachmentUploader.vue`.
  - [x] Bangun `server/utils/embed-allowlist.ts` dan `app/components/studio/SandboxedEmbed.vue` (`https:` wajib, allowlist domain, `<iframe sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer">`).
  - [x] Tambahkan tombol **Copy Static Export** (Markdown frontmatter) untuk promosi manual ke rute publik + status `promoted`.
  - **DoD Fase 4:** Unit test embed allowlist & sanitasi lampiran lulus; seluruh endpoint dilindungi guard server-side.

- [x] **Fase 5 — Studio: Maintenance Tracker**
  - [x] Bangun API CRUD `/api/studio/maintenance` (`index.get`, `index.post`, `[id].patch`, `[id].delete`).
  - [x] Bangun UI `app/pages/studio/maintenance.vue` & `app/components/studio/MaintenanceBoard.vue` (`active`, `frozen`, `planned`, `completed`, prioritas `P1–P5`, fase, milestone, blocker, tanggal review).
  - [x] Verifikasi 0 rute/JSON publik yang membaca tabel `maintenance_items`.
  - **DoD Fase 5:** CRUD & filter status siap dipakai setelah Supabase terhubung.

- [x] **Fase 6 — QA Keamanan, Audit SEO/Prerender & Cutover Vercel** *(QA lokal lulus; menunggu deploy live Vercel)*
  - [x] Unit test `tests/security-and-pipeline.test.mjs` (4/4 lulus: streak, anonimisasi GitHub, embed allowlist, sanitasi lampiran & TTL).
  - [x] Uji keamanan live Nitro server (16/16 lulus: 4 rute publik `200`, `github-activity.json` `200`, `sitemap.xml` hanya 4 rute publik, `/login` `200` + `noindex` + tanpa kata Sign Up/Register, `/signup` & `/register` `404`, `/studio/**` `302 -> /login`, `/api/studio/**` `401`, `/api/auth/me` `authenticated: false`).
  - [x] Audit bundle `.output/public/` & source publik (0 temuan `SUPABASE_SERVICE_ROLE_KEY`, `@supabase`, atau `/api/studio`).
  - [x] Hapus workflow GitHub Pages lama `.github/workflows/deploy.yml`.
  - [ ] *(Tindakan eksternal pemilik)* Konfigurasi Environment Variables di Vercel Project Settings (sesuai `.env.example`), deploy ke production, lalu uji login admin live, RLS lintas user, upload/Signed URL PDF/dataset, dan `curl -I` rute privat di domain Vercel.
  - **DoD Fase 6:** Seluruh gate lokal lulus; siap cutover & smoke test live di Vercel.
