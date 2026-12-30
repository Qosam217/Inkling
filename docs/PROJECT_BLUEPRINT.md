# PROJECT_BLUEPRINT.md

## Ringkasan Proyek
Transformasi portofolio statis (awal: Vue + Vite di GitHub Pages) menjadi platform multi-portofolio pribadi berbasis **Nuxt (Vue 3 Hybrid SSR/Prerender)** di **Vercel**, dengan batas ketat antara **3 portofolio publik statis (tanpa DB)** dan **area privat (SSR + auth guard + Supabase)**.

## Batas Rute & Akses
| Jalur | Mode Render | Akses DB / Supabase | Catatan |
| :--- | :--- | :--- | :--- |
| `/` | Prerender (SSG) | Tidak ada | Hub navigasi 3 portofolio |
| `/engineering` | Prerender (SSG) | Tidak ada | Teknik Nuklir, simulasi, analisis energi |
| `/programmer` | Prerender (SSG) | Tidak ada | Software engineering + GitHub snapshot JSON |
| `/personal` | Prerender (SSG) | Tidak ada | Profil, catatan bacaan, 3D/kreatif + GitHub snapshot JSON |
| `/login` | SSR | Auth login saja | Form login admin tunggal (**tanpa Sign Up**) |
| `/studio/**` | SSR + Server Guard | Ya (RLS admin) | Catatan pikiran/penelitian, lampiran, embed, maintenance |
| `/api/studio/**` | Server Route | Ya (Admin session) | CRUD privat & penerbitan Signed URL berumur pendek |

## Pipeline GitHub Activity (Zero DB on Public)
- Workflow GitHub Actions terjadwal tiap 24 jam (`cron: "0 0 * * *"` + `workflow_dispatch`) mengambil ringkasan metrik `Qosam217` menggunakan token di GitHub Secrets.
- Hasil ditulis ke `public/data/github-activity.json` dan dikonsumsi langsung oleh `/programmer` serta `/personal`.
- Jika fetch API gagal, pertahankan JSON lama agar halaman publik tidak kosong.

## Alur Promosi Konten ke Publik
1. Draf `thought`/`research`, lampiran PDF/dataset, dan catatan `maintenance_items` disimpan privat di Supabase.
2. Jika ada bagian yang ingin tampil di publik, kurasi dan pindahkan secara manual ke konten statis/prerender (tidak ada query publik ke tabel `posts`).

## Strategi Migrasi & Deployment (Vercel)
- Konfigurasikan `routeRules` di `nuxt.config.ts` untuk `prerender: true` pada rute publik dan `ssr: true` pada `/login`, `/studio/**`, serta `/api/studio/**`.
- Sesi admin menggunakan cookie `HttpOnly`, `SameSite=Lax`, dan `Secure` di production.
- Rute privat diberi `noindex, nofollow` dan dikecualikan dari `sitemap.xml`.