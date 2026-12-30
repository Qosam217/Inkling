# Architecture Boundaries — Strict Agent Rules

Aturan ini **wajib** dipatuhi oleh seluruh agen AI dan kontributor pada setiap perubahan kode di repository ini.

1. **Zero DB & Zero Supabase on Public Routes**
   - `app/pages/index.vue`, `app/pages/engineering.vue`, `app/pages/programmer.vue`, `app/pages/personal.vue`, `app/layouts/default.vue`, `app/data/*`, serta seluruh komponen di `app/components/public/**` **dilarang** mengimpor `@supabase/*`, memanggil Supabase REST/GraphQL/Storage, memanggil `/api/studio/**`, atau membaca tabel `posts`, `post_attachments`, `maintenance_items`, dan `admin_profiles`.
   - Konten publik harus 100% statis/prerendered.

2. **Static Snapshot Only for GitHub Activity**
   - Widget aktivitas GitHub di `/programmer` dan `/personal` **hanya** boleh membaca file aset statis `public/data/github-activity.json` (diakses via `/data/github-activity.json`).
   - Dilarang memanggil GitHub API langsung dari browser dengan token.
   - File `public/data/github-activity.json` dilarang memuat nama repositori privat, URL repositori privat, *commit message*, nama branch, atau daftar file.
   - Skrip cron 24 jam wajib mempertahankan JSON lama apabila fetch API gagal.

3. **Single Admin Only — Dilarang Sign Up / Register**
   - Jangan pernah membuat halaman `/signup`, `/register`, `/auth/signup`, endpoint registrasi, tombol daftar, maupun tautan "Create account" / "Sign up" pada `/login` atau komponen lain.
   - Self-registration wajib tetap nonaktif di Supabase Auth.

4. **Server-Side Auth Guard Wajib**
   - Seluruh proteksi `/studio/**` dan `/api/studio/**` **wajib** ditegakkan di sisi server (`server/middleware/studio-auth.ts` dan verifikasi ulang di handler bila sensitif) menggunakan cookie `HttpOnly`, `SameSite=Lax`, dan `Secure` di production.
   - Menyembunyikan UI di sisi client (route middleware client / `v-if`) **tidak pernah** dianggap cukup sebagai batas keamanan.

5. **Private Storage Bucket & Short-Lived Signed URLs Only**
   - Lampiran PDF dan dataset wajib berada di bucket privat `studio-private-assets` (`public = false`).
   - Dilarang membuat bucket publik atau mengekspos URL permanen untuk lampiran privat.
   - Signed URL wajib diterbitkan di sisi server setelah verifikasi sesi admin dengan TTL pendek (`60–300` detik).

6. **Sandboxed External Embeds dengan Allowlist Domain**
   - URL embed eksternal pada `posts.external_embeds` wajib divalidasi di sisi server: hanya `https:` dan hostname yang cocok dengan `STUDIO_EMBED_ALLOWLIST`.
   - Rendering wajib memakai `<iframe sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer" loading="lazy">` tanpa `allow-top-navigation` atau `allow-popups-to-escape-sandbox`.

7. **Batas Promosi Manual & Privasi Maintenance Tracker**
   - Postingan `thought`/`research` dan `maintenance_items` (`active`/`frozen`/`planned`/`completed`) 100% privat dan dilarang terekspos di endpoint atau halaman publik mana pun.
   - Promosi konten ke publik hanya boleh dilakukan secara manual ke file data statis repo.

8. **Secret Hygiene & Isolasi SEO**
   - `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` (mode privat ini), `ADMIN_EMAIL`, dan `GH_STATS_TOKEN` **dilarang** masuk ke `runtimeConfig.public`, kode browser, log error, atau git history.
   - Seluruh rute privat (`/login`, `/studio/**`, `/api/**`) wajib memiliki header/meta `noindex, nofollow` serta dikecualikan dari `sitemap.xml` dan di-`Disallow` pada `public/robots.txt`.

9. **Integritas `routeRules` Hybrid**
   - Jangan mengubah `prerender: true` pada `/`, `/engineering`, `/programmer`, dan `/personal` menjadi SSR yang bergantung pada database.
   - Jangan mengubah `/login`, `/studio/**`, atau `/api/**` menjadi prerendered/statis.
