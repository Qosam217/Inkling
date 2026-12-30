# Implementation Plan: Safe Private GitHub Activity Showcase

## 1. Tujuan & Ruang Lingkup
Menampilkan konsistensi aktivitas *software engineering* (termasuk kontribusi dari repositori *private*) di web portofolio tanpa membocorkan informasi sensitif (nama repo, *commit message*, kode, atau aktivitas terkait repo pekerjaan/kantor) dan tanpa bergantung pada pihak ketiga seperti Tableau.

---

## 2. Arsitektur Alur Data (Simplified Pipeline)

```text
[GitHub GraphQL API] 
       │  (Scheduled via GitHub Actions - 1x sehari)
       ▼
[Python Aggregator & Anonymizer Script]
       │  (Filter repo kantor, ubah nama repo -> kategori umum, hitung metrik agregat)
       ▼
[Static JSON File]  ──► Commit ke repo portofolio (`public/data/github-stats.json`)
       │                ATAU upsert ke tabel publik Supabase
       ▼
[Frontend Portfolio UI] (Custom Contribution Heatmap + Weekly Velocity + Tech Focus Chart)
```

### Keunggulan Arsitektur Ini:
* **Zero Runtime Latency:** Web portofolio membaca JSON statis yang di-cache CDN, tidak terkena *rate-limit* GitHub API saat pengunjung membuka web.
* **Privacy by Design:** Proses anonimisasi terjadi sebelum data menyentuh penyimpanan publik.
* **Low Maintenance:** Berjalan otomatis via GitHub Actions gratis.

---

## 3. Keamanan & Aturan Anonimisasi (Wajib)

1. **Token Permission:**
   * Gunakan **Fine-grained Personal Access Token (PAT)** atau Classic PAT dengan scope minimal (`read:user`, `repo` hanya untuk membaca metadata kontribusi akun pribadi).
   * Simpan sebagai `GH_STATS_TOKEN` di **GitHub Actions Secrets**.
2. **Blacklist / Whitelist Filter:**
   * Kecualikan seluruh organisasi atau repo yang berkaitan dengan pekerjaan/kantor (`EXCLUDED_ORGS`, `EXCLUDED_REPOS`).
3. **Data Sanitization:**
   * **DIBUANG:** Nama repositori, URL repo, *commit message*, nama *branch*, daftar file yang diubah.
   * **DISIMPAN:** Tanggal/minggu aktivitas, total kontribusi harian, distribusi tipe aktivitas (*Commits*, *PRs*, *Issues*, *Reviews*), serta persentase aktivitas berdasarkan **kategori domain** (misal: `Web & Frontend`, `Backend & Data`, `Game Dev`, `Research/Scripts`).

---

## 4. Skema Output JSON (`github-stats.json`)

```json
{
  "last_updated": "2026-12-30T01:00:00Z",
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

---

## 5. Tahapan Implementasi

### Fase 1: Setup Akses & Mapping Kategori
- [ ] Buat PAT *read-only* di pengaturan akun GitHub dan simpan ke Secrets repo portofolio.
- [ ] Buat file konfigurasi lokal/secret `REPO_CATEGORY_MAP` (JSON string di GitHub Secrets) untuk memetakan nama repo privat ke kategori umum, misalnya: `{"project-a": "Web & Fullstack", "project-b": "Game Dev"}`, dengan nilai *fallback* `"Other Personal Projects"`.

### Fase 2: Skrip Python Pengambil & Pengolah Data
- [ ] Tulis skrip `scripts/fetch_github_stats.py` yang memanggil `https://api.github.com/graphql`.
- [ ] Gunakan query `user(login: $username) { contributionsCollection { contributionCalendar { ... } commitContributionsByRepository { ... } } }`.
- [ ] Terapkan filter pengecualian repo kantor dan hitung *streak*, *moving average* mingguan, serta agregasi kategori.
- [ ] Simpan hasil bersih ke `public/data/github-stats.json`.

### Fase 3: Otomatisasi GitHub Actions
- [ ] Buat workflow `.github/workflows/update-github-stats.yml` dengan jadwal `cron: '0 18 * * *'` (01:00 WIB setiap hari) + `workflow_dispatch`.
- [ ] Jalankan skrip Python, lalu lakukan `git commit` & `git push` otomatis hanya jika isi `github-stats.json` berubah.

### Fase 4: Komponen UI di Web Portofolio
- [ ] Buat komponen **Engineering Activity Section** yang menampilkan:
  1. **KPI Cards:** Total kontribusi 1 tahun terakhir, *Longest Streak*, dan persentase hari aktif.
  2. **Contribution Calendar Grid:** *Heatmap* ala GitHub yang warnanya disesuaikan dengan tema portofolio.
  3. **Focus Area Bar / Donut:** Distribusi waktu pengerjaan per kategori domain (`Web`, `Data`, `Game Dev`) menggunakan Recharts/ECharts atau CSS bar sederhana.
  4. **Badge Transparansi:** Catatan kecil *"Aggregated from public & anonymized private personal repositories"* agar *reviewer* paham konteks datanya.