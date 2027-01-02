<p align="center">
  <img src="web/client/src/assets/illustration/illustrasi-github-README.jpeg" alt="Ilustrasi BISA — Business Intelligence & Smart Automation untuk UMKM" width="100%">
</p>

<h1 align="center">BISA: Business Intelligence & Smart Automation</h1>

<p align="center">
  <strong>Operasional UMKM lebih rapi, cepat, dan terkendali dengan agen AI, data lokal-first, dan persetujuan pemilik usaha.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Go-1.27.5-00ADD8?style=for-the-badge&logo=go&logoColor=white" alt="Go">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/Tauri-v2-FFC131?style=for-the-badge&logo=tauri&logoColor=black" alt="Tauri">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite">
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="MIT License">
</p>

---

## Apa itu BISA?

**BISA (Business Intelligence & Smart Automation)** adalah aplikasi untuk membantu pemilik usaha kecil dan menengah (UMKM) mengotomasi operasional penjualan, stok, dan tagihan. BISA menggabungkan tiga hal utama:

- **Chat Agent berbasis AI** yang bisa membaca data usaha lokal (CSV, Excel, SQLite, dan database) lalu membantu menjawab pertanyaan atau menyusun aksi.
- **Kontrol pemilik usaha** melalui Approval Gate, agen berjalan bertahap dan aksi penting tetap menunggu persetujuan atau PIN Owner.
- **Aplikasi web dan desktop yang terhubung** — web untuk mengelola workspace, anggota, dan kebijakan; desktop (Tauri) untuk bekerja dengan sumber data lokal di komputer kasir/pemilik.

Cocok untuk pemilik warung, toko, kafe, atau usaha jasa yang ingin mulai memakai AI tanpa harus memindahkan seluruh data ke cloud.

## Struktur Repositori

| Lokasi                  | Isi                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------- |
| [`web/`](web/README.md) | Backend HTTP API **Go + Fiber v2** dan frontend **React + Rsbuild** di `web/client/`. |
| [`gui/`](gui/README.md) | Aplikasi desktop **BISA Desktop** berbasis **Tauri v2 + React + Rust**.               |

Daftar fitur lengkap tersedia di [`FITUR.md`](FITUR.md). Detail pengembangan tiap bagian ada di [`web/AGENTS.md`](web/AGENTS.md) dan [`gui/AGENTS.md`](gui/AGENTS.md).

## Daftar Isi

- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [System Prerequisites](#system-prerequisites)
- [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)
- [Usage Example](#usage-example)
- [Demo Credentials](#demo-credentials)
- [License & Acknowledgments](#license--acknowledgments)

## Key Features

### Autentikasi & Manajemen Tim

- Login email & kata sandi, Google OAuth, magic link email (tautan sekali pakai berlaku 15 menit), sesi bearer token 30 hari, dan logout.
- Login magic link memakai halaman **Cek Email Anda** dengan tombol kirim ulang berjeda 45 detik.
- Registrasi mandiri untuk **owner**; usaha & workspace baru dibuat otomatis dan akun aktif setelah **verifikasi email** (tautan berlaku 24 jam, sekali pakai).
- Halaman **/verify-email** untuk cek email dan kirim ulang tautan verifikasi (jeda 45 detik), serta **/verify-email/verify** untuk aktivasi.
- Staf bergabung lewat undangan email (link berlaku 24 jam, sekali pakai) dan disetujui owner terlebih dahulu.
- RBAC **owner/staff/superadmin** dengan permission tersimpan di database dan ditegakkan di backend; superadmin punya semua permission dan tidak bisa dibuat lewat register publik.
- Saat login, role **superadmin** diarahkan ke **/workspace** dengan dashboard gateway nyata: telemetri 24 jam, CRUD provider AI (hapus dengan dialog konfirmasi) + uji koneksi, tarif per 1M token, dan log latensi/error dari database. Tidak ada seed provider atau tarif; superadmin mengisi sendiri.
- Staf yang dinonaktifkan langsung kehilangan akses, termasuk sesi yang masih aktif.
- Email anggota hanya terlihat oleh owner; staf melihat ringkasan nama dan peran melalui `GET /api/v1/members`.

### Chat Agent & Kecerdasan Buatan

- Chat Agent (web & GUI) memakai streaming SSE melalui backend Go ke provider AI aktif di database (dikelola superadmin); daftar model diambil dari gateway, lengkap dengan riwayat di SQLite.
- Riwayat percakapan chat tersimpan di server per akun (`store_id` + `user_id`) lewat `/api/v1/chat/conversations`, sehingga akun yang sama di perangkat berbeda melihat riwayat yang sama (fallback SQLite/localStorage saat offline). Riwayat lokal dimigrasikan ke akun saat login lalu dihapus, dan daftar id percakapan server disimpan per akun agar riwayat tidak tertukar antar-akun di perangkat yang sama.
- Dropdown model AI di GUI melebar mengikuti nama model agar tidak terpotong.
- Orkestrasi agen utama memakai LLM tool calling (maksimal 4 putaran) dan manajer **sub-agent** (maksimal 2 aktif, timeout 60 detik).
- Tool data lokal: baca header, preview, profil data, filter, agregasi, join, cek stok menipis, dan daftar piutang.
- Mendukung sumber data **CSV, TSV, TXT, XLSX, XLSM, ODS, SQLite**, serta dialog tambah database **MySQL/PostgreSQL/SQLite**.
- Anggaran token dinamis per model dengan pemadatan konteks otomatis: riwayat/tool log dipadatkan sebelum melewati ambang (default 128k), dengan retry paksa bila provider tetap melaporkan context overflow.
- Balasan Chat GUI dirender sebagai markdown: tabel (scroll horizontal dan perataan kolom), blockquote, garis pemisah, coret, serta tautan aman tanpa HTML mentah.
- Tool `whatsapp_drafts` menyiapkan maksimal 10 draf WhatsApp dari nomor di data lokal (CSV/XLSX/ODS) dengan tautan `https://wa.me/62xxxx?text=...`; kartu Chat GUI bisa edit pesan, membuka WhatsApp, menandai terkirim, dan menampilkan respon jelas bila nomor WhatsApp tidak ditemukan.
- Jika model lupa memanggil `whatsapp_drafts` padahal pengguna meminta WhatsApp, backend otomatis menyiapkan draf dari file data yang dibaca (utamakan status `Belum Lunas`) dengan template default berisi nama, jumlah utang, total dibayar, sisa utang, dan status.
- Jawaban akhir saat ada draf WhatsApp diringkas menjadi satu kalimat pengantar agar tidak menampilkan daftar tautan/tombol mentah; tampilan utama memakai kartu WhatsApp ala k7 dengan total nilai, pratinjau penerima, daftar maksimal 10 penerima scrollable dengan tombol **Kirim WhatsApp** per penerima yang selalu terlihat, mendukung urutan utang terbesar dan jumlah penerima dari permintaan (mis. "1 aja"), placeholder template seperti `{sum(Sisa Utang)}` diisi nilai baris, aksi Nanti/Tolak/Setujui & Kirim, edit pesan, dan catatan Audit Log; payload kartu disimpan sebagai metadata pesan di SQLite/localStorage sehingga kartu tetap tampil setelah percakapan dimuat ulang.
- Tampilan Chat Agent GUI bergaya editorial: gelembung pengguna halus dan balasan AI dalam bubble putih berbingkai dengan sudut lancip kiri atas, avatar bot pixel, trace sub-agent lipat berlabel jumlah sub-agent dan durasi, kartu persetujuan aksi dinamis (PO, diskon, audit, laporan) dengan opsi Nanti/Tolak/Setujui, serta toolbar ikon Salin/Ulangi/Suka/Tidak suka tanpa pemisah di bawah bubble.
- Chat GUI menampilkan ringkasan **N Sub-Agent selesai dalam X.X dtk**; panel detail sub-agent otomatis terbuka selama proses stream dan terlipat setelah selesai (bisa dibuka manual), Agen Utama merencanakan tool lalu mendelegasikan ke maksimal 2 sub-agent berperan (Pengumpul Data dan Penyusun Aksi) secara paralel, mengambil hasilnya, dan menyusun jawaban akhir; ringkasan sub-agent muncul, pertanyaan sederhana tanpa tool tidak membuat sub-agent, kartu daftar file hanya tampil untuk permintaan daftar file murni, tombol aksi balasan (Salin, Ulangi, Suka, Tidak suka), dan hanya memakai satu area scroll thread sehingga tidak ada scrollbar ganda di halaman chat.
- Umpan balik Suka/Tidak suka tersimpan per pesan asisten di kolom `feedback` tabel `chat_messages` (PostgreSQL saat login, fallback SQLite/localStorage), sehingga status tetap muncul saat riwayat dimuat ulang.
- Pada sesi login, hingga 12 jawaban yang diberi Suka/Tidak suka di toko yang sama disisipkan ke system prompt sebagai contoh belajar (tiru yang disukai, hindari yang tidak disukai). Umpan balik dari fallback lokal belum dipakai agen.
- Halaman **Token AI**: ringkasan saldo, pembelian paket dengan kode promo, dan daftar tarif model DeepSeek & GLM.

### Desktop Sync & Data Lokal

- Aplikasi desktop Tauri terhubung ke backend dan menautkan sesi lewat deep link `bisa://auth?token=...`.
- Desktop mendorong sumber, log sinkronisasi, dan telemetri ke backend; web tetap menampilkan data meski desktop ditutup.
- Sinkronisasi di engine lokal membaca ulang sumber dan membandingkannya dengan snapshot baris di SQLite; log mencatat jumlah data baru dan data yang dihapus. GUI menjalankan sinkron otomatis tiap 30 detik dan tidak menulis log duplikat saat data tidak berubah.
- Sinkronisasi izin sumber dua arah: perubahan izin di web tercermin di GUI, sumber khusus server tampil di desktop.
- Chat Agent membaca daftar folder sumber dari sumber lokal Tauri, fallback localStorage, dan sumber desktop yang tersinkron ke server (hanya yang aktif); jika request chat tidak membawa folder, backend memakai folder dari sumber desktop aktif milik store tersebut. Di aplikasi Tauri, isi file sumber aktif (base64, maks. 8 MB per pesan) ikut dikirim ke backend agar tool data tetap bisa menganalisis folder lokal walau backend berjalan di mesin lain.
- Tombol peniti di composer chat menampilkan daftar **Database tersedia** (sumber aktif); klik salah satu item menambahkan badge konteks `/namafile` di kotak input, misalnya `/database_penjualan.xls`, yang dikirim bersama pesan dan langsung ditargetkan agen ke tool data. Badge bisa dilepas sebelum mengirim. Saat riwayat percakapan dimuat dan agen sedang menjawab, chat menampilkan skeleton loading. Jawaban agen selalu dibersihkan agar berbahasa Indonesia tanpa identitas model atau aksara asing.
- Log sinkronisasi tersimpan nyata di SQLite, termasuk pembacaan file Excel untuk nama sheet dan jumlah baris.

### Approval Gate & Keamanan

- **Approval Gate dua langkah**: antrean tiket → keputusan **PIN Owner 4 digit**.
- Sesi PIN kedaluwarsa otomatis dalam 5 menit dan kartu kembali ke antrean.
- Dukungan persetujuan massal dengan dialog konfirmasi PIN.
- Audit Log berisi ringkasan aktivitas dan log sinkronisasi nyata.
- Rate limiter backend berbasis sesi bearer tervalidasi (fallback per IP) dengan header `X-RateLimit-*`.
- Pengaturan akun: profil, avatar, keamanan (2FA/TOTP, backup codes), dan daftar perangkat/sesi aktif.

### Workspace Web & BISA Desktop

- Halaman workspace: **Overview & Usage**, **Folder & Database**, **Approval Gate**, **Audit Log**, **Policy**, **Token AI**, dan **Pengaturan Akun**.
- **Overview & Usage** web dan GUI memakai endpoint tenant yang sama, `GET /api/v1/overview?range=7d|30d|month`, sehingga metrik selalu sinkron.
- Metrik nyata mencakup panggilan AI, token masuk/keluar, estimasi biaya dari tarif per 1M token, grafik harian WIB, rincian per model, status desktop, dan log sinkron terbaru.
- Biaya berlabel **Estimasi**; panggilan dengan model yang belum memiliki harga ditandai terpisah dan tidak dianggap nol terkonfirmasi.
- Overview hanya untuk owner/admin (permission `workspace.manage`); staf tidak melihat biaya/pemakaian seluruh workspace, dan superadmin tetap memakai dashboard telemetri terpisah.
- Overview web & GUI punya filter **7 Hari / Bulan** di dropdown titik tiga grafik; mode Bulan menampilkan data bulanan, data di-cache dan di-prefetch per rentang agar ganti switch instan tanpa reload, plus skeleton 1:1, grafik kosong datar (garis nol + batang abu), dan galat + coba lagi.
- Overview GUI menyamai web: hero ringkasan, `SegmentedMetrics`, grafik harian/bulanan + Status BISA Desktop bertab folder, lalu tabel Aktivitas Sinkronisasi Terbaru penuh (maks. 10 entri) di bawah dengan skeleton 1:1.
- Tabel aktivitas dan log sinkron di web memakai padding sel `px-5 py-3.5` dan header `px-5 py-3` seperti GUI.
- Owner dapat mengelola identitas usaha, mengundang staf, mengatur izin, dan memutus desktop aktif.
- Halaman **Policy** GUI memakai kartu identitas usaha ala web dan dropdown aturan gate bergaya proyek; Hak Akses & Peran mengikuti layout web tanpa menampilkan nama usaha berulang untuk owner.
- Antarmuka web dan desktop memakai sistem desain yang sama: dark/light mode, font lokal, ilustrasi pixel art, dan skeleton loading.
- Layout desktop responsif: sidebar menjadi drawer saat ukuran jendela mengecil.

## Tech Stack

| Bagian                           | Teknologi                                                                                                                          |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Backend (`web/`)**             | Go 1.27.5, Fiber v2, PostgreSQL via pgx v5, go-playground/validator, godotenv, bcrypt, Google OAuth, provider AI OpenAI-compatible (chat/SSE via gateway database), SMTP (Mailtrap) |
| **Frontend web (`web/client/`)** | React 19, TanStack Router, Rsbuild 2 (Rspack), Tailwind CSS v4, Base UI/shadcn, Recharts, GSAP, next-themes, lucide-react, Biome   |
| **Desktop (`gui/`)**             | Tauri v2, Rust (edition 2024), React 19, Vite 7, Tailwind CSS v4, Base UI, Recharts, GSAP, rusqlite, calamine, Vitest              |
| **Database**                     | PostgreSQL (lokal atau Neon-compatible) untuk backend; SQLite lokal di aplikasi desktop                                            |

## System Prerequisites

- **Go 1.27.5+** sesuai `web/go.mod`.
- **Node.js (LTS)** dan **pnpm** untuk frontend web dan GUI.
- **PostgreSQL** yang dapat diakses (lokal atau Neon) beserta connection string untuk `DATABASE_URL`.
- **Rust toolchain** (rustup, mendukung edition 2024) dan dependensi sistem **Tauri v2** untuk menjalankan GUI desktop. Di Windows: Microsoft C++ Build Tools dan WebView2; di Linux/macOS ikuti prasyarat resmi Tauri.
- **Opsional:** kredensial Google OAuth dan kredensial SMTP (misalnya Mailtrap) untuk email undangan dan magic link. API key provider AI diatur superadmin dari dashboard.

## Environment Variables

Berkas `.env` diabaikan Git; jangan pernah meng-commit kredensial. Contoh tersedia di `web/.env.example` dan `gui/.env.example`.

### Backend (`web/.env`)

| Variabel                | Wajib | Default                                             | Keterangan                                                                                                |
| ----------------------- | ----- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | Ya    | —                                                   | Connection string PostgreSQL. API dan perintah migrate/seed gagal start bila kosong.                      |
| `APP_NAME`              | Tidak | `bisa-api`                                          | Nama aplikasi Fiber.                                                                                      |
| `APP_ENV`               | Tidak | `development`                                       | Saat ini API hanya berjalan pada mode `development`.                                                      |
| `HOST`                  | Tidak | `127.0.0.1`                                         | Alamat listen; harus `127.0.0.1` atau `localhost`.                                                        |
| `PORT`                  | Tidak | `8080`                                              | Port HTTP API.                                                                                            |
| `MIGRATIONS_DIR`        | Tidak | `./migrations`                                      | Folder berkas migrasi SQL.                                                                                |
| `SESSION_TTL`           | Tidak | `720h`                                              | Masa berlaku sesi login (30 hari).                                                                        |
| `FRONTEND_URL`          | Tidak | `http://localhost:3000`                             | Base URL frontend untuk redirect OAuth dan link undangan.                                                 |
| `CORS_ALLOW_ORIGINS`    | Tidak | origin localhost:3000/5173/5174                     | Daftar origin yang diizinkan, dipisahkan koma.                                                            |
| `READ_TIMEOUT`          | Tidak | `10s`                                               | Timeout baca HTTP.                                                                                        |
| `WRITE_TIMEOUT`         | Tidak | `150s`                                              | Timeout tulis HTTP; harus cukup panjang untuk streaming SSE Chat Agent.                                   |
| `IDLE_TIMEOUT`          | Tidak | `60s`                                               | Timeout koneksi idle.                                                                                     |
| `SHUTDOWN_TIMEOUT`      | Tidak | `10s`                                               | Batas waktu graceful shutdown.                                                                            |
| `BODY_LIMIT_MB`         | Tidak | `16`                                                | Batas ukuran body request (MB); default 16 agar isi file sumber dari desktop muat.                        |
| `RATE_LIMIT_MAX`        | Tidak | `100`                                               | Batas per jendela waktu per sesi bearer tervalidasi; tanpa token atau token tidak valid, dihitung per IP. |
| `RATE_LIMIT_WINDOW`     | Tidak | `1m`                                                | Jendela waktu rate limit.                                                                                 |
| `SERVE_CLIENT`          | Tidak | `true`                                              | Sajikan `client/dist` dari server Go bila tersedia.                                                       |
| `CLIENT_DIST`           | Tidak | `./client/dist`                                     | Lokasi hasil build frontend.                                                                              |
| `GOOGLE_CLIENT_ID`      | Tidak | —                                                   | Client ID Google OAuth.                                                                                   |
| `GOOGLE_CLIENT_SECRET`  | Tidak | —                                                   | Client secret Google OAuth.                                                                               |
| `GOOGLE_REDIRECT_URL`   | Tidak | `http://localhost:8080/api/v1/auth/google/callback` | Callback OAuth Google.                                                                                    |
| `AI_CONTEXT_WINDOW`     | Tidak | `128000`                                            | Ukuran context window model (token).                                                                      |
| `AI_OUTPUT_TOKENS`      | Tidak | `8000`                                              | Reservasi token output untuk anggaran konteks.                                                            |
| `SMTP_HOST`             | Tidak | —                                                   | Host SMTP untuk email undangan staf dan tautan magic link (contoh: `bulk.smtp.mailtrap.io`).             |
| `SMTP_PORT`             | Tidak | `587`                                               | Port SMTP STARTTLS. Mailtrap juga menerima port `2525` bila `587` terblokir.                              |
| `SMTP_USER`             | Tidak | —                                                   | Nama pengguna SMTP (Mailtrap: `api`).                                                                     |
| `SMTP_PASS`             | Tidak | —                                                   | Kata sandi/token SMTP.                                                                                    |
| `SMTP_FROM`             | Tidak | `BISA <hello@noreply.1only.my.id>`                  | Alamat pengirim email undangan dan magic link.                                                            |
| `SEED_PASSWORD`         | Tidak | `password`                                          | Password akun demo saat menjalankan seeder.                                                               |
| `SEED_STORE_NAME`       | Tidak | `BISA Local Development`                            | Nama usaha yang dibuat seeder.                                                                            |
| `SEED_STORE_SLUG`       | Tidak | `bisa-local-development`                            | Slug usaha yang dibuat seeder.                                                                            |
| `SEED_EMAIL`            | Tidak | —                                                   | Bila diisi, seeder hanya membuat satu akun kustom dengan email ini.                                       |
| `SEED_NAME`             | Tidak | `Local User`                                        | Nama akun kustom seeder.                                                                                  |
| `SEED_ROLE`             | Tidak | `owner`                                             | Role akun kustom seeder (`owner`/`staff`/`superadmin`).                                                                |

### Frontend web (`web/client`)

| Variabel         | Wajib | Default            | Keterangan                                                                                               |
| ---------------- | ----- | ------------------ | -------------------------------------------------------------------------------------------------------- |
| `PUBLIC_API_URL` | Tidak | `''` (same-origin) | Base URL API untuk build frontend. Saat dev, proxy Rsbuild meneruskan `/api` ke `http://127.0.0.1:8080`. |

### Desktop (`gui/.env`)

| Variabel       | Wajib | Default                                 | Keterangan                                                                                                 |
| -------------- | ----- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `VITE_API_URL` | Tidak | `''`                                    | Base URL backend untuk request API GUI. Saat dev, proxy Vite meneruskan `/api` ke `http://127.0.0.1:8080`. |
| `VITE_WEB_URL` | Tidak | `http://localhost:5173/login?desktop=1` | URL halaman login web yang dibuka browser saat login desktop.                                              |

## Getting Started

> Semua contoh perintah di bawah dijalankan dari root repositori kecuali disebutkan lain.

### 1. Backend (`web/`)

```bash
cd web
cp .env.example .env    # isi DATABASE_URL dan variabel integrasi bila diperlukan
go mod download
go run ./cmd/migrate    # opsional; API juga menjalankan migrasi saat start
go run ./cmd/seed       # membuat akun demo
go run ./cmd/api        # berjalan di http://localhost:8080
```

### 2. Frontend web (`web/client/`)

```bash
cd web/client
pnpm install
pnpm dev                # http://localhost:5173
```

Build produksi:

```bash
pnpm build              # hasil di web/client/dist
```

Jika `web/client/dist/index.html` ada dan `SERVE_CLIENT=true`, backend Go menyajikan frontend dan fallback SPA di `http://localhost:8080`.

### 3. Desktop GUI (`gui/`)

```bash
cd gui
pnpm install
pnpm tauri dev          # Vite dev server :5174 + jendela Tauri
```

Hanya menjalankan frontend di browser:

```bash
pnpm dev                # http://localhost:5174
```

Di aplikasi Tauri, tombol **Masuk** membuka halaman login web (`?desktop=1`) di browser; setelah login, sesi dikirim ke desktop melalui deep link `bisa://auth?token=...`.

### Verifikasi

```bash
# backend (dari web/)
go test ./...

# frontend web (dari web/client/)
pnpm exec tsc --noEmit
pnpm run check

# GUI (dari gui/)
pnpm test
pnpm exec tsc --noEmit

# shell Rust (dari gui/src-tauri/)
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

## Usage Example

### Health check dan login API

```bash
curl http://localhost:8080/health

# login sebagai owner demo
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"owner@example.com","password":"password"}'

# gunakan token dari respons login untuk endpoint terproteksi
curl http://localhost:8080/api/v1/auth/me \
  -H "Authorization: Bearer <TOKEN>"

# minta tautan masuk magic link (dikirim lewat SMTP)
curl -X POST http://localhost:8080/api/v1/auth/magic-link \
  -H "Content-Type: application/json" \
  -d '{"email":"owner@example.com"}'

# tukar token dari tautan email menjadi sesi
curl -X POST http://localhost:8080/api/v1/auth/magic-link/verify \
  -H "Content-Type: application/json" \
  -d '{"token":"<TOKEN_DARI_EMAIL>"}'

# aktifkan akun owner dari tautan verifikasi email
curl -X POST http://localhost:8080/api/v1/auth/verify-email/confirm \
  -H "Content-Type: application/json" \
  -d '{"token":"<TOKEN_VERIFIKASI>"}'

# ringkasan Overview & Usage tenant (owner/admin; range 7d, 30d, atau month)
curl "http://localhost:8080/api/v1/overview?range=7d" \
  -H "Authorization: Bearer <TOKEN>"
```

Semua respons API memakai envelope `{ "success": ..., "data": ..., "error": ..., "request_id": ... }`.

### Alur aplikasi

1. Buka `http://localhost:5173/login` lalu masuk dengan akun demo. Owner diarahkan ke Onboarding/Beranda Owner; staf diarahkan ke Tugas Saya.
2. Owner dapat mengundang staf, mengatur policy, memantau Overview & Usage (pemakaian AI, estimasi biaya, status desktop, log sinkron nyata), Desktop Sync, Approval Gate, Audit Log, dan Token AI dari sidebar workspace.
3. Jalankan desktop dengan `pnpm tauri dev`, lalu gunakan tombol **Masuk** untuk menautkan sesi web ke aplikasi desktop.
4. Buka menu Desktop Sync untuk menarik sumber dan log dari server; sumber yang ditambahkan di web ikut tampil dan dapat diaktifkan atau dihapus dari desktop.
5. Di Pengaturan Policy, owner dapat mengubah identitas usaha, mengedit atau menghapus staf, dan memutus desktop aktif.
6. Untuk mencoba Chat Agent, login sebagai superadmin lalu tambah provider AI dan API key di menu Provider & Model; setelah itu pilih folder/berkas sumber dan kirim prompt dari Chat Agent.
7. Endpoint chat tersedia di `GET /api/v1/chat/models`, `POST /api/v1/chat`, dan `POST /api/v1/chat/stream`; riwayat per akun lewat `GET/POST /api/v1/chat/conversations`, `GET/POST/DELETE /api/v1/chat/conversations/:id/messages`, `POST /api/v1/chat/conversations/:id/feedback` (wajib sesi login). Endpoint superadmin: `/api/v1/superadmin/providers`, `/api/v1/superadmin/pricing`, `/api/v1/superadmin/logs`, `/api/v1/superadmin/telemetry` (wajib role `superadmin`).

## Demo Credentials

Jalankan `go run ./cmd/seed` dari folder `web/` terlebih dahulu. Seeder membuat usaha **BISA Local Development** dengan akun berikut:

| Role       | Email                     | Password   | Akses utama                                                                                          |
| ---------- | ------------------------- | ---------- | ---------------------------------------------------------------------------------------------------- |
| Owner      | `owner@example.com`       | `password` | Onboarding, Overview & Usage, undangan staf, policy, Desktop Sync, Approval Gate, Audit Log, Chat Agent |
| Staff      | `staff@example.com`       | `password` | Tugas Saya, Chat Agent, dan akses terbatas sesuai permission                                         |
| Superadmin | `superadmin@example.com`  | `password` | Semua permission platform (role `superadmin`)                                                        |

Nilai password dan akun dapat diubah lewat `SEED_PASSWORD`, `SEED_EMAIL`, `SEED_NAME`, dan `SEED_ROLE`. Kredensial ini hanya untuk pengembangan/demo; ganti sebelum dipakai di produksi.

## License & Acknowledgments

**License:** Proyek ini dirilis di bawah lisensi **MIT** — bebas digunakan, dimodifikasi, dan didistribusikan dengan tetap menyertakan pemberitahuan hak cipta. Lihat berkas [`LICENSE`](LICENSE) untuk detail lengkapnya.

**Acknowledgments:** Terima kasih kepada proyek dan layanan open source yang dipakai, antara lain Go, Fiber, pgx, go-playground/validator, React, TanStack Router, Rsbuild/Rspack, Tailwind CSS, Base UI, shadcn/ui, Recharts, GSAP, lucide-react, next-themes, Tauri, Rust, rusqlite, calamine, Vite, Vitest, Biome, Fontsource (Plus Jakarta Sans, Rubik, Geist Mono), serta layanan Google OAuth, penyedia model AI OpenAI-compatible, Mailtrap/SMTP, dan PostgreSQL/Neon.
