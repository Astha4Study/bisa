# AGENTS.md — BISA Website & Web Dashboard

## 1. Ringkasan Proyek

Repositori ini mencakup dua sisi web dari ekosistem **BISA (*Business Intelligence & Smart Automation*)**:

1. **Website Publik (Landing Page):** Halaman pengenalan produk untuk UMKM, edukasi alur kerja agen AI, edukasi keamanan/RBAC, demo multi-agen, dan pusat unduhan installer **BISA Desktop (`.exe`)**.
2. **Web Dashboard (Workspace):** Antarmuka pada lapisan *Frontend (Users)* untuk autentikasi (*login*), pemilihan peran (*select-role*), pemantauan kuota penggunaan (*usage monitoring*), status sinkronisasi aplikasi desktop lokal, pengaturan *policy layers* (termasuk RBAC), *Approval Gate*, dan peninjauan *audit trail*.

Implementasi web berada di `web/client` dengan stack:

- **Framework:** React 19 + TanStack Router (file-based routing, auto code splitting) + Rsbuild 2 (Rspack).
- **Styling:** Tailwind CSS v4, token shadcn/ui, `cn` helper, `tw-animate-css`.
- **Komponen:** shadcn/ui berbasis **Base UI** (`@base-ui/react`), ikon `lucide-react`, grafik `recharts`, animasi landing `gsap`.
- **Tema:** light/dark mode via `next-themes` (`attribute="class"`).
- **Font & aset:** font lokal via `@fontsource-variable/*`; gambar lokal di `src/assets`; kompresi gambar production build via `@rsbuild/plugin-image-compress`.

## 2. Prinsip Desain & Identitas Visual

- **Latar Belakang:** Kanvas putih bersih dengan pola *grid* arsitektural tipis 1px dari `@/lib/grid` (`--grid-line: #eef1f6` di light mode, `#363636` di dark mode). Grid dipakai di section publik, layout `_auth`, dan area konten `_workspace`.
- **Sistem Komponen:** Gaya **D2 Studio | Modern Component Library** dengan token semantik shadcn: kartu `rounded-lg border bg-card shadow-sm`, teks `text-foreground` / `text-muted-foreground`, latar `bg-muted/40`, dan pembulatan konsisten. Komponen workspace/auth memakai token dari `src/App.css` agar dark mode tetap benar; section publik yang sudah ada masih memakai palet terang eksplisit (`bg-white`, `slate-*`) dan dipertahankan sesuai desainnya.
- **Tipografi:** Semua font di-import lokal di `src/App.css` (tidak memakai Google Fonts/CDN).
  - `font-title` / `font-heading`: **Plus Jakarta Sans Variable** — judul, heading, nama brand.
  - `font-sans`: **Rubik Variable** — body text, UI umum, tombol, navigasi (`html` default `font-sans`).
  - `font-label` / `font-mono`: **Geist Mono Variable** — label metadata, badge, angka/tabular, kode, status, dan kunci data.
  - Bobot: judul/heading komponen workspace memakai maksimal `font-semibold`; `font-bold`/`font-extrabold` hanya untuk hero/heading landing page dan angka metrik workspace (nilai KPI/tabular). Hindari teks uppercase pada label/tabel; gunakan kapitalisasi normal.
- **Aksen Pixel Art & Warna:** Palet aksen memakai Tailwind `blue-600` (Tech Blue), `emerald-*` (Pixel Emerald), `amber-*` (Warm Amber), `red-*` (bahaya), dengan teks `slate-*`/token foreground. Ilustrasi *pixel art* 8-bit/16-bit (Gerobak Bakso, Gerobak Mie Ayam, karakter, perisai, timeline) memakai aset lokal dan `[image-rendering:pixelated]`.
- **Logo:** Komponen `Logo` (`src/components/icon.tsx`) otomatis memilih `lightmode-logo.png` / `darkmode-logo.png` sesuai tema. Toggle tema ada di `ThemeSwitcher` pada sidebar workspace.
- **Tombol Aksi:** Tombol primary/secondary/danger memakai `ButtonPrimary`, `ButtonSecondary`, `ButtonDanger` dari `@/components/pixel-button` (gaya pixel border-2, bayangan offset, varian dark mode). Komponen `Button` shadcn hanya untuk tombol ikon/toolbar/kontrol kecil.
- **Kontrol Form:** Gunakan komponen shadcn/Base UI (`Input`, `Checkbox`, `Switch`, `Textarea`, `Table`, `Button`); untuk select gunakan `SelectBasic` (select polos) atau `SelectIcon` (select ber-ikon + simbol operator), bukan `<select>` native.
- **Navigasi Internal:** Semua tautan internal memakai `Link` dari `@/components/link` (pembungkus TanStack Router), bukan tag `<a>` langsung. `ButtonPrimary`/`ButtonSecondary`/`ButtonDanger` menerima prop `to`/`hash` untuk merender `Link`.

## 3. Struktur Halaman

### A. Halaman Publik (`_public` layout: Header + Footer)

- **`/` (Landing Page):** `HeroSection`, `FeatureSection`, `HowItWorkSection`, `CTASection`.
  - *Navbar:* Logo `BISA`, menu `Fitur`, `Cara Kerja`, `Keamanan`, `Unduh`; tombol `Lihat demo` (`/demo`) dan `Login` (`/login`, atau `/workspace` bila sudah login).
  - *Hero:* Headline otomasi penjualan & operasional UMKM, CTA unduh `.exe`, info versi, ilustrasi pixel.
- **`/features`:** `FeaturesHeroSection`, `FeatureSection`, `IntegrationSection` — fitur inti (*Task Decomposition*, *Tool Calling* & data lokal, Deteksi Anomali, *Memory & RAG*, *Approval Gate*) dan integrasi ekosistem.
- **`/how-it-works`:** `HowItWorksHeroSection`, `TimelineSection`, `PlayBookSection` — alur kerja agen dan panduan penggunaan.
- **`/security`:** `SecurityHeroSection`, `RoleMatrixSection`, `AuditLogAndLocalFirstPrivacy` — matriks hak akses RBAC (3 peran × 6 modul), local-first vault, dan audit log.
- **`/download`:** `CTASection` varian download + `InstalationGuideSection` — unduhan dan panduan instalasi BISA Desktop.
- **`/demo`:** `DemoHeroSection`, `MultiAgentWorkspaceSection` — demo multi-agen.

### B. Halaman Auth & Onboarding (`_auth` layout: tanpa sidebar, latar grid + ilustrasi full-screen)

- **`/login`:** Form email + kata sandi (state lokal, toggle tampilkan sandi, checkbox "Ingat saya"), tombol Google (mock), link ke `/register`, logo kanan atas. Submit mengarah ke `/workspace`.
- **`/register`:** Form Nama Lengkap, Email Aktif, Kata Sandi, tombol Google (mock), link ke `/login`. Submit saat ini mengarah ke `/workspace`.
- **`/select-role`:** Pemilihan peran **Admin**, **Owner**, atau **Staff** dalam kartu; form kontekstual:
  - Admin/Owner: Nama Usaha + PIN Approval Owner (4 digit).
  - Staff: Kode Workspace Owner + Posisi Tugas (`Kasir Shift` / `Admin Gudang`).
  - Submit mengarah ke `/workspace`.
- Catatan: autentikasi, pemilihan role, dan penyimpanan sesi masih berupa UI/prototype lokal (`isLoggedIn = false` di `header.tsx`); belum ada guard route/server. Integrasi API/session wajib ditambahkan sebelum produksi.

### C. Halaman Workspace (`_workspace` layout: AppSidebar + AppHeader + grid)

- **`/workspace` (Overview & Usage Monitoring):**
  - `WorkspaceHero` (identitas usaha/agen aktif), `SegmentedMetrics` (KPI), `DailyUsage` (grafik Recharts Token & Tool Calling), `DesktopStatus` (status sinkronisasi `.exe`), `ApprovalGateWorkspace`, `RecentActivityWorkspace`.
- **`/workspace/desktop-sync`:** `DesktopAgentBridge`, `TelemetryStrip`, `FolderMapping` (sumber database/folder lokal), `RecentSync` (log sinkronisasi).
- **`/workspace/approval-gate`:** `ApprovalGate` (antrean keputusan Owner dengan PIN dan *reasoning/trigger*) dan `GateOtomation` (ambang batas pemicu gate).
- **`/workspace/audit-log`:** `AuditSummaryStrip` (metrik 7 hari, biaya AI, integritas hash) dan `AuditTrail` (tabel riwayat + filter status).
- **`/workspace/policy`:** `WorkspaceIdentity` (identitas usaha & status enkripsi/agen), `GateRulesOtonom` (aturan gate & batas otonomi), `AccessRights` (matriks RBAC), `CriticalSecurity` (keamanan PIN & perangkat).
- **Belum ada halaman `/users` terpisah:** manajemen peran saat ini ada di kartu `AccessRights` pada `/workspace/policy`.

## 4. Alur Kerja Sistem (Selaras GUI Desktop)

Alur end-to-end yang sama berlaku di Web Dashboard (`web/client`) dan BISA Desktop (`gui`); detail modul desktop ada di `gui/AGENTS.md`.

**Alur 1 — Masuk & pemilihan peran:**

1. Login dengan email + kata sandi di `/login` (web) atau layar login desktop.
2. Pilih peran **Admin**, **Owner**, atau **Staff** beserta form kontekstual (`/select-role` di web; layar pairing desktop): Admin/Owner isi Nama Usaha + PIN Approval Owner (4 digit); Staff isi Kode Workspace Owner + Posisi Tugas (`Kasir Shift` / `Admin Gudang`).
3. Masuk ke workspace: web `/workspace`, desktop jendela utama `Overview & Usage`.
4. *Status prototype:* submit `/login` dan `/register` saat ini langsung ke `/workspace`, dan `/select-role` berdiri sendiri; alur target mewajibkan pemilihan peran sebelum workspace. Sesi dan guard role belum ada di server.

**Alur 2 — Tujuan → agen → Approval Gate → audit (*Perceive–Reason–Act–Learn*):**

1. Pengguna (semua role) menginput tujuan operasional harian di desktop (`Overview & Usage` → *Goal Input*); web menampilkan workspace yang sama saat goal input tersedia.
2. *Orchestrator & Planner Agent*, *Memory & RAG*, dan *Specialist Agents* bekerja. Hanya desktop yang membaca data lokal via *Local Data Connector* (allowlist) dan mengirim ringkasan via REST API / WebSocket. Progres tampil *real-time* di desktop, sedangkan KPI, grafik usage, dan status desktop tampil di `/workspace` web.
3. Sebelum aksi berisiko (tulis/hapus database lokal, PO > ambang, diskon > ambang, broadcast WhatsApp > batas) agen dijeda; tiket *Approval Gate* dibuat di *Backend & Governance* dan muncul di kedua sisi.
4. `staff` hanya dapat **mengajukan**; `owner` (atau `admin` pada mode UMKM tunggal) memutuskan `Setujui` / `Revisi` / `Tolak` dengan PIN Owner 4 digit. Keputusan berlaku di desktop dan web.
5. Aksi yang disetujui dieksekusi desktop; metrik usage dan jejak audit (hash SHA-256) dikirim ke backend.
6. Web menampilkan hasil di `/workspace` (usage & aktivitas terbaru), `/workspace/approval-gate`, dan `/workspace/audit-log`; desktop menampilkan data yang sama di modul `Overview & Usage`, `Approval Gate`, dan `Audit Log`.

**Alur 3 — Konfigurasi policy & perangkat:**

- Aturan gate (`GateRulesOtonom`), hak akses peran (`AccessRights`), dan keamanan PIN/perangkat (`CriticalSecurity`) diatur di `/workspace/policy` (web) atau `Pengaturan Policy` (desktop), dan berlaku ke seluruh agen di kedua sisi.
- Sumber kebenaran policy adalah *Backend & Governance*; perubahan di satu sisi tersinkron ke sisi lain via API/WebSocket. Hanya `admin`/`owner` yang boleh mengubah sesuai matriks RBAC; `staff` tidak.
- `admin` menautkan sumber lokal dan perangkat (`LAPTOP-KASIR-01`) lewat `Desktop Sync` di desktop; aksi `Putuskan Desktop` mencabut sesi perangkat tersebut.

**Peta modul web ↔ desktop:**

| Fungsi | Web (`web/client`) | GUI Desktop (`gui`) |
| --- | --- | --- |
| Login | `/login` | Layar Login |
| Pilih peran / pairing | `/select-role` | Layar Pairing Perangkat |
| Overview & Usage | `/workspace` | `Overview & Usage` |
| Sinkronisasi lokal | `/workspace/desktop-sync` | `Desktop Sync (.exe)` |
| Approval Gate | `/workspace/approval-gate` | `Approval Gate` |
| Audit Log | `/workspace/audit-log` | `Audit Log` |
| Policy | `/workspace/policy` | `Pengaturan Policy` |

## 5. Sistem Peran (RBAC — 3 Role)

Peran kanonik yang dipilih user di `/select-role` dan ditampilkan di `/security`:

- **`admin` (UMKM Mandiri / Pengelola Teknis):**
  - Input tujuan, lihat progres & hasil analisis.
  - Akses penuh ke *policy layers*, *audit trail*, kuota usage, koneksi API/database lokal, dan manajemen user.
  - Dapat memvalidasi *Approval Gate* (opsional pada mode UMKM tunggal).
- **`owner` (Pemilik Usaha dengan Tim/Staf):**
  - Otoritas utama di *Approval Gate*: `Setujui`, `Revisi`, `Tolak` dengan PIN Owner.
  - Mengatur batasan aturan bisnis di *policy layers*, memantau *usage* & anomali, memeriksa *audit trail*.
  - Koneksi API/database lokal & kelola user bersifat opsional sesuai konfigurasi; kredensial API mentah dan konfigurasi infrastruktur bukan wewenang utama.
- **`staff` (Operator Harian / Kasir / Gudang):**
  - Memilih sumber data yang diizinkan, input tujuan operasional rutin, melihat progres dan hasil analisis.
  - Dapat **mengajukan** aksi ke *Approval Gate*, tetapi **tidak dapat** menekan `Setujui`/`Revisi`/`Tolak` pada aksi berisiko tinggi.
  - **Dilarang** mengubah *policy layers*, koneksi API/database lokal, manajemen user, dan hanya boleh melihat *audit trail*/*usage* miliknya sendiri.

**Implementasi RBAC di FE saat ini (masih statis):**

- Kartu `AccessRights` di `/workspace/policy` (data-driven, state lokal) berisi peran awal `Owner (Pak Budi)` (terkunci), `Kasir Shift`, dan `Admin Gudang`, plus tombol `Peran Baru` untuk menambah peran kustom.
- Kolom izin: **Baca POS Lokal** (`Penuh` / `Terbatas Shift` / `Stok Saja` / `Ditolak`), **Approve Gate & PIN** (`Butuh PIN Owner` / `Ditolak`), dan **Ubah Policy** (`Diizinkan` / `Ditolak`).
- `Staff` belum memiliki UI terbatas yang aktif karena belum ada session/role context; seluruh pembatasan nyata tetap harus ditegakkan di *Backend & Governance*.

## 6. Aturan Pengembangan untuk AI Coding Agent

- **Keamanan RBAC:** Validasi *role* wajib ditegakkan melalui *Backend & Governance* pada setiap endpoint API, bukan hanya menyembunyikan tombol di UI. UI hanya membantu pengalaman pengguna.
- **Render Aset Pixel:** Gunakan `[image-rendering:pixelated]` untuk gambar *pixel art*; simpan ilustrasi di `src/assets/illustration/*` dan logo di `src/assets/logo/*`, jangan memakai URL eksternal.
- **Kompresi Gambar:** Plugin `@rsbuild/plugin-image-compress` sudah aktif di `rsbuild.config.ts` dan hanya memproses gambar saat `pnpm run build` (bukan `dev`). Jangan menghapus konfigurasi ini; file sumber di `src/assets` tetap besar.
- **Pemisahan Tugas:** Website/Dashboard **tidak** membaca berkas lokal pengguna secara langsung; seluruh pembacaan data lokal dilakukan oleh aplikasi desktop dan dikirim ringkasannya melalui REST API / WebSocket.
- **Routing & Struktur File:** Route ada di `src/routes` (file-based TanStack Router), komponen halaman di `src/pages`. `src/routeTree.gen.ts` di-generate otomatis—jangan edit manual. Layout utama: `_public`, `_auth`, `_workspace`.
- **Gaya Kode UI:** Gunakan bahasa Indonesia untuk nama variabel/state lokal dan label UI. Komponen halaman di `src/pages/workspace`, `_workspace`, dan `_auth` tidak memakai `id`/`aria-label` (gunakan `<label>`, `sr-only`, `<fieldset>/<legend>`, atau teks alternatif agar aksesibilitas tetap terjaga). Halaman publik boleh memakai `id` untuk anchor section (`#fitur`, `#cara-kerja`, `#unduh`, `#audit-log`) dan `aria-label` pada grup kontrol/tablist. Form terkontrol memakai `useState`; input auth diinisialisasi kosong dengan placeholder.
- **Kontrol & Tombol:** Utamakan komponen reusable yang ada (`pixel-button`, `SelectBasic`, `SelectIcon`, `Switch`, `Checkbox`, `Input`, `Table`) daripada membuat ulang kontrol native atau hardcode gaya tombol.
- **Format & Verifikasi:** Dari `web/client`, jalankan `pnpm exec tsc --noEmit` dan `pnpm run build` setelah perubahan; gunakan Biome (`pnpm run check` atau `pnpm exec biome check --write <file>`) untuk format/lint. Dokumentasi tooling klien ada di `web/client/AGENTS.md`.
