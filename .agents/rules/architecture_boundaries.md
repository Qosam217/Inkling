# Architecture Boundaries — Strict Rules

1. **Zero DB on Public Routes:** File di `pages/index.vue`, `pages/engineering.vue`, `pages/programmer.vue`, `pages/personal.vue`, dan komponen publiknya **tidak boleh** mengimpor Supabase client, memanggil `/api/studio/**`, atau membaca tabel `posts`/`maintenance_items`.
2. **Static Snapshot Only for GitHub Activity:** Komponen aktivitas GitHub di `/programmer` dan `/personal` hanya boleh membaca `public/data/github-activity.json` (atau artefak build statis setara). Jangan memanggil GitHub API langsung dari browser dengan token.
3. **Single Admin, No Sign Up:** Jangan pernah membuat halaman `/register`, `/signup`, tombol daftar akun, atau alur self-registration pada `/login`.
4. **Server-Side Guard Mandatory:** Proteksi `/studio/**` dan `/api/studio/**` harus berjalan di server middleware/handler menggunakan cookie `HttpOnly`. Guard di komponen Vue saja tidak cukup.
5. **Private Storage Only:** Lampiran PDF dan dataset wajib berada di bucket privat `studio-private-assets` dan diakses lewat Signed URL berumur pendek setelah verifikasi sesi admin.
6. **Secret Hygiene:** `SUPABASE_SERVICE_ROLE_KEY` dan token GitHub dilarang masuk ke `runtimeConfig.public` atau bundle client.