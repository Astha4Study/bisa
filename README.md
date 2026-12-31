# BISA — Business Intelligence & Smart Automation

Monorepo aplikasi **BISA** untuk membantu UMKM mengotomasi operasional penjualan, stok, dan tagihan dengan agen AI, lokal-first data connector, serta kontrol persetujuan pemilik usaha.

Repositori ini berisi dua aplikasi utama:

- [`web/`](web/README.md) — Backend HTTP API Go + Fiber v2 dan frontend React + Rsbuild di `web/client/`.
- [`gui/`](gui/README.md) — Aplikasi desktop BISA Desktop berbasis Tauri v2 + React + Rust di `gui/`.

Daftar fitur lengkap tersedia di [`FITUR.md`](FITUR.md), sedangkan detail pengembangan tiap bagian ada di [`web/AGENTS.md`](web/AGENTS.md) dan [`gui/AGENTS.md`](gui/AGENTS.md).

## Key Features

- Autentikasi email & kata sandi, Google OAuth, sesi bearer token 30 hari, dan logout.
- Registrasi mandiri untuk owner; staf bergabung lewat undangan email dan persetujuan owner.
- Antrean persetujuan gabung staf di GUI owner menyegarkan otomatis (polling 15 detik, fokus jendela) dengan badge, banner, dan tombol Tinjau Permintaan.
- RBAC owner/staff dengan permission tersimpan di database dan penegakan akses di backend.
- Staf yang mendaftar via link undangan berstatus `pending`: hanya muncul di antrean persetujuan owner, baru masuk tabel anggota setelah disetujui.
- Tampilan Pengaturan Policy untuk staf menampilkan usaha, peran, dan pemilik yang menugaskan tanpa galat akses daftar anggota.
- Owner dapat menyetujui/menolak staf tanpa PIN; GUI meminta PIN Owner 4 digit prototipe hanya saat menghapus staf (belum diverifikasi server).
- Hak Akses & Peran web memuat anggota, undangan, dan antrean gabung lewat satu endpoint; refresh otomatis hanya saat tab aktif setiap 30 detik.
- Staf melihat nama pemilik usaha dan rekan staf lewat endpoint ringkas hanya-baca `GET /api/v1/members` (tanpa wewenang kelola anggota).
- Daftar anggota untuk staf menyertakan baris diri sendiri berlabel "(kamu)", sehingga akun yang masih pending pun tetap terlihat.
- Email anggota tidak ditampilkan ke staf (kolom "—" di web, nama usaha di GUI); hanya pemilik yang melihat email lengkap.
- Onboarding profil usaha untuk owner serta pengalihan staf ke halaman Tugas Saya.
- Policy GUI: owner dapat mengubah identitas usaha, mengedit/menghapus staf, dan memutus desktop aktif.
- Chat Agent dengan streaming SSE via API Golang ke model Kenari, tool calling data lokal, sub-agent, dan riwayat SQLite.
- Desktop Sync: GUI mendorong sumber, log sinkronisasi, dan telemetri ke backend serta menarik sumber/log server untuk digabung dengan data lokal.
- Sinkronisasi izin sumber dua arah: perubahan izin di web tercermin di GUI; sumber khusus server tampil dan dapat diaktifkan/dihapus dari desktop.
- Dukungan sumber data lokal CSV, TSV, TXT, XLSX, XLSM, ODS, SQLite, serta dialog tambah database MySQL/PostgreSQL/SQLite di web.
- Approval Gate dua langkah dengan antrean tiket, keputusan PIN Owner, dan sesi PIN kedaluwarsa 5 menit.
- Halaman workspace: Overview & Usage, Folder & Database, Approval Gate, Audit Log, Policy, Token AI, dan Pengaturan Akun.
- Token AI: ringkasan saldo, pembelian paket dengan kode promo, dan daftar tarif model DeepSeek & GLM.
- Audit log dengan ringkasan aktivitas dan tampilan log sinkronisasi nyata dari SQLite.
- Antarmuka web dan desktop memakai sistem desain yang sama: dark/light mode, font lokal, ilustrasi pixel art, dan skeleton loading.

## Tech Stack

| Bagian | Teknologi |
| --- | --- |
| Backend (`web/`) | Go 1.27.5, Fiber v2, PostgreSQL via pgx v5, go-playground/validator, godotenv, bcrypt, Google OAuth, Kenari API (chat/SSE), Resend |
| Frontend web (`web/client/`) | React 19, TanStack Router, Rsbuild 2 (Rspack), Tailwind CSS v4, Base UI/shadcn, Recharts, GSAP, next-themes, lucide-react, Biome |
| Desktop (`gui/`) | Tauri v2, Rust (edition 2024), React 19, Vite 7, Tailwind CSS v4, Base UI, Recharts, GSAP, rusqlite, calamine, Vitest |
| Database | PostgreSQL (lokal atau Neon-compatible) untuk backend; SQLite lokal di aplikasi desktop |

## System Prerequisites

- **Go 1.27.5+** sesuai `web/go.mod`.
- **Node.js (LTS)** dan **pnpm** untuk frontend web dan GUI.
- **PostgreSQL** yang dapat diakses (lokal atau Neon) beserta connection string untuk `DATABASE_URL`.
- **Rust toolchain** (rustup, mendukung edition 2024) dan dependensi sistem **Tauri v2** untuk menjalankan GUI desktop. Di Windows: Microsoft C++ Build Tools dan WebView2; di Linux/macOS ikuti prasyarat resmi Tauri.
- **Opsional:** kredensial Google OAuth, API key Kenari, dan API key Resend untuk fitur integrasi terkait.

## Environment Variables

Berkas `.env` diabaikan Git; jangan pernah meng-commit kredensial. Contoh tersedia di `web/.env.example` dan `gui/.env.example`.

### Backend (`web/.env`)

| Variabel | Wajib | Default | Keterangan |
| --- | --- | --- | --- |
| `DATABASE_URL` | Ya | — | Connection string PostgreSQL. API dan perintah migrate/seed gagal start bila kosong. |
| `APP_NAME` | Tidak | `bisa-api` | Nama aplikasi Fiber. |
| `APP_ENV` | Tidak | `development` | Saat ini API hanya berjalan pada mode `development`. |
| `HOST` | Tidak | `127.0.0.1` | Alamat listen; harus `127.0.0.1` atau `localhost`. |
| `PORT` | Tidak | `8080` | Port HTTP API. |
| `MIGRATIONS_DIR` | Tidak | `./migrations` | Folder berkas migrasi SQL. |
| `SESSION_TTL` | Tidak | `720h` | Masa berlaku sesi login (30 hari). |
| `FRONTEND_URL` | Tidak | `http://localhost:3000` | Base URL frontend untuk redirect OAuth dan link undangan. |
| `CORS_ALLOW_ORIGINS` | Tidak | origin localhost:3000/5173/5174 | Daftar origin yang diizinkan, dipisahkan koma. |
| `READ_TIMEOUT` | Tidak | `10s` | Timeout baca HTTP. |
| `WRITE_TIMEOUT` | Tidak | `15s` | Timeout tulis HTTP. |
| `IDLE_TIMEOUT` | Tidak | `60s` | Timeout koneksi idle. |
| `SHUTDOWN_TIMEOUT` | Tidak | `10s` | Batas waktu graceful shutdown. |
| `BODY_LIMIT_MB` | Tidak | `4` | Batas ukuran body request (MB). |
| `RATE_LIMIT_MAX` | Tidak | `100` | Batas per jendela waktu per sesi bearer tervalidasi; tanpa token atau token tidak valid, dihitung per IP. |
| `RATE_LIMIT_WINDOW` | Tidak | `1m` | Jendela waktu rate limit. |
| `SERVE_CLIENT` | Tidak | `true` | Sajikan `client/dist` dari server Go bila tersedia. |
| `CLIENT_DIST` | Tidak | `./client/dist` | Lokasi hasil build frontend. |
| `GOOGLE_CLIENT_ID` | Tidak | — | Client ID Google OAuth. |
| `GOOGLE_CLIENT_SECRET` | Tidak | — | Client secret Google OAuth. |
| `GOOGLE_REDIRECT_URL` | Tidak | `http://localhost:8080/api/v1/auth/google/callback` | Callback OAuth Google. |
| `KENARI_API_KEY` | Tidak | — | API key untuk Chat Agent (Kenari). |
| `KENARI_BASE_URL` | Tidak | `https://kenari.id/v1` | Base URL API Kenari. |
| `KENARI_MODEL` | Tidak | `kenari-free` | Model default Chat Agent. |
| `KENARI_CONTEXT_WINDOW` | Tidak | `128000` | Ukuran context window model (token). |
| `KENARI_OUTPUT_TOKENS` | Tidak | `8000` | Reservasi token output untuk anggaran konteks. |
| `RESEND_API_KEY` | Tidak | — | API key Resend untuk email undangan staf. |
| `RESEND_FROM` | Tidak | `BISA <onboarding@resend.dev>` | Alamat pengirim email undangan. |
| `SEED_PASSWORD` | Tidak | `password` | Password akun demo saat menjalankan seeder. |
| `SEED_STORE_NAME` | Tidak | `BISA Local Development` | Nama usaha yang dibuat seeder. |
| `SEED_STORE_SLUG` | Tidak | `bisa-local-development` | Slug usaha yang dibuat seeder. |
| `SEED_EMAIL` | Tidak | — | Bila diisi, seeder hanya membuat satu akun kustom dengan email ini. |
| `SEED_NAME` | Tidak | `Local User` | Nama akun kustom seeder. |
| `SEED_ROLE` | Tidak | `owner` | Role akun kustom seeder (`owner`/`staff`). |

### Frontend web (`web/client`)

| Variabel | Wajib | Default | Keterangan |
| --- | --- | --- | --- |
| `PUBLIC_API_URL` | Tidak | `''` (same-origin) | Base URL API untuk build frontend. Saat dev, proxy Rsbuild meneruskan `/api` ke `http://127.0.0.1:8080`. |

### Desktop (`gui/.env`)

| Variabel | Wajib | Default | Keterangan |
| --- | --- | --- | --- |
| `VITE_API_URL` | Tidak | `''` | Base URL backend untuk request API GUI. Saat dev, proxy Vite meneruskan `/api` ke `http://127.0.0.1:8080`. |
| `VITE_WEB_URL` | Tidak | `http://localhost:5173/login?desktop=1` | URL halaman login web yang dibuka browser saat login desktop. |

## Getting Started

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
```

Semua respons API memakai envelope `{ "success": ..., "data": ..., "error": ..., "request_id": ... }`.

### Alur aplikasi

1. Buka `http://localhost:5173/login` lalu masuk dengan akun demo. Owner diarahkan ke Onboarding/Beranda Owner; staf diarahkan ke Tugas Saya.
2. Owner dapat mengundang staf, mengatur policy, memantau Desktop Sync, Approval Gate, Audit Log, dan Token AI dari sidebar workspace.
3. Jalankan desktop dengan `pnpm tauri dev`, lalu gunakan tombol **Masuk** untuk menautkan sesi web ke aplikasi desktop.
4. Buka menu Desktop Sync untuk menarik sumber dan log dari server; sumber yang ditambahkan di web ikut tampil dan dapat diaktifkan atau dihapus dari desktop.
5. Di Pengaturan Policy, owner dapat mengubah identitas usaha, mengedit atau menghapus staf, dan memutus desktop aktif.
6. Untuk mencoba Chat Agent, pilih folder/berkas sumber di menu Folder & Database, lalu kirim prompt dari halaman Chat Agent (memerlukan `KENARI_API_KEY` untuk respons model).
7. Endpoint chat tersedia di `GET /api/v1/chat/models`, `POST /api/v1/chat`, dan `POST /api/v1/chat/stream`.

## Demo Credentials

Jalankan `go run ./cmd/seed` dari folder `web/` terlebih dahulu. Seeder membuat usaha **BISA Local Development** dengan akun berikut:

| Role | Email | Password | Akses utama |
| --- | --- | --- | --- |
| Owner | `owner@example.com` | `password` | Onboarding, Beranda Owner, undangan staf, policy, Desktop Sync, Approval Gate, Audit Log, Chat Agent |
| Staff | `staff@example.com` | `password` | Tugas Saya, Chat Agent, dan akses terbatas sesuai permission |

Nilai password dan akun dapat diubah lewat `SEED_PASSWORD`, `SEED_EMAIL`, `SEED_NAME`, dan `SEED_ROLE`. Kredensial ini hanya untuk pengembangan/demo; ganti sebelum dipakai di produksi.

## License & Acknowledgments

**License:** Repositori ini belum memiliki berkas `LICENSE`, sehingga ketentuan lisensi belum ditetapkan secara resmi. Hubungi pemilik repositori sebelum menggunakan, menyalin, atau mendistribusikan kode.

**Acknowledgments:** Terima kasih kepada proyek dan layanan open source yang dipakai, antara lain Go, Fiber, pgx, go-playground/validator, React, TanStack Router, Rsbuild/Rspack, Tailwind CSS, Base UI, shadcn/ui, Recharts, GSAP, lucide-react, next-themes, Tauri, Rust, rusqlite, calamine, Vite, Vitest, Biome, Fontsource (Plus Jakarta Sans, Rubik, Geist Mono), serta layanan Google OAuth, Kenari AI, Resend, dan PostgreSQL/Neon.
