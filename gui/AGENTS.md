# AGENTS.md — BISA Desktop App GUI (.exe)

## 1. Ringkasan Proyek

**BISA Desktop** adalah aplikasi desktop Windows (`.exe`) pada lapisan *Frontend (Users)* yang terhubung ke *Backend & Governance (API Orchestrator)* melalui **REST API / WebSocket**. Tugas utamanya:

- Membaca berkas dan basis data lokal UMKM (database kasir/POS, Excel/CSV stok, faktur lokal) secara aman.
- Memfasilitasi interaksi pengguna dengan *Agentic AI Core* dalam siklus *Perceive–Reason–Act–Learn*.
- Menjadi mitra aplikasi dari **Web Dashboard (`web/client`)** dengan modul, istilah, desain, dan aturan peran yang sama, sehingga data lokal yang diproses desktop langsung terlihat di Web Dashboard.

**Implementasi saat ini:** `gui/` adalah aplikasi **Tauri v2** dengan frontend React 19 + Vite + Tailwind CSS v4 di `gui/src` dan shell Rust di `gui/src-tauri`. UI semua modul sudah ada dengan shell ala Docker Desktop (top bar, sidebar berkelompok, status bar) dan halaman utama Chat Agent (gaya Claude new-chat); aplikasi dapat dijelajahi sebagai tamu dan terhubung ke backend lewat login web (deep-link `bisa://auth?token=`) atau formulir dalam aplikasi saat preview browser (sesi, /auth/me, /users, /invitations) (Chat Agent, Overview & Usage, Kasir POS, Desktop Sync, Approval Gate, Audit Log, Pengaturan Policy) dengan data statis; belum ada REST API / WebSocket ke Backend & Governance. Test UI ada di `gui/src/**/*.test.tsx` (Vitest + Testing Library) dan mengikuti TDD. Tangkapan layar verifikasi ada di `gui/screenshots/`.

## 2. Prinsip Desain & Identitas Visual (Selaras Web Dashboard)

GUI desktop wajib memakai sistem desain yang sama dengan `web/AGENTS.md`:

- **Latar Belakang:** Kanvas putih bersih dengan pola *grid* arsitektural tipis 1px (`--grid-line: #eef1f6` di light mode, `#363636` di dark mode).
- **Sistem Komponen:** Kartu `rounded-lg`, border 1px, `shadow-sm`, permukaan `bg-card` / `bg-muted`, teks `foreground` / `muted`. Sediakan token light & dark sejak awal (padanan token shadcn di `web/client/src/App.css`), bukan hardcode warna.
- **Tipografi:** Gunakan font lokal yang sama dengan web (tanpa CDN):
  - Judul/heading/brand: **Plus Jakarta Sans** (`font-title`).
  - Body/UI umum/tombol/navigasi: **Rubik** (`font-sans`).
  - Label metadata, badge, angka/tabular, kode, path berkas, query, log, *reasoning trace*: **Geist Mono** (`font-label` / `font-mono`).
  - Bobot: heading komponen maksimal `font-semibold`; `bold`/`extrabold` hanya untuk hero/heading utama dan angka KPI. Hindari teks uppercase pada label/tabel; gunakan kapitalisasi normal.
- **Aksen Pixel Art & Warna:** Palet Tailwind: `blue-600` (Tech Blue), `emerald-*` (Pixel Emerald), `amber-*` (Warm Amber), `red-*` (bahaya), teks `slate-*` / token foreground. Ilustrasi pixel art memakai aset lokal (salin dari `web/client/src/assets/illustration` bila perlu) dengan `image-rendering: pixelated`; jangan memakai URL gambar eksternal.
- **Logo & Tema:** Logo light/dark mengikuti tema aktif; sediakan toggle tema di sidebar seperti `ThemeSwitcher` web.
- **Tombol Aksi:** Padanan `ButtonPrimary`, `ButtonSecondary`, `ButtonDanger` dari web: `border-2`, sudut `rounded`, `shadow-[2px_2px_0_...]` yang mengecil saat hover, varian dark mode (primary `blue-600`/border `slate-900`; secondary putih/`slate-900`; danger `red-600`/border `red-900`). Tombol ikon/toolbar kecil memakai gaya tombol sekunder/ghost yang setara shadcn `Button`.
- **Kontrol Form:** Input, checkbox, switch, select, dan tabel memakai komponen reusable bergaya shadcn/Base UI (padanan `Input`, `Checkbox`, `Switch`, `SelectBasic`, `SelectIcon`, `Table`), bukan widget native polos yang tidak seragam. Untuk select: `SelectBasic` (polos) atau `SelectIcon` (ber-ikon dengan simbol operator `>`/`<`).
- **Navigasi Internal:** Semua tautan antarhalaman di dalam GUI memakai komponen navigasi terpusat; tautan ke Web Dashboard (`Buka Web Dashboard`) membuka browser ke URL dashboard, bukan `<a>` mentah di tiap komponen.
- **Aksesibilitas:** Gunakan label teks/`<label>`/teks alternatif pada kontrol; hindari `id`/`aria-label` yang tidak perlu pada halaman workspace.

## 3. Struktur Layout & Modul GUI Desktop

Struktur navigasi meniru `_workspace` di web: sidebar kiri (dengan grup menu) + header atas + area konten ber-grid.

### 3.1 Layar Login & Pairing Perangkat

- Autentikasi memakai akun yang sama dengan Web Dashboard (`/login`), form email + kata sandi (state lokal, awalan kosong), toggle tampilkan sandi, checkbox "Ingat saya".
- **Pemilihan peran (`select-role`):** kartu peran **Admin**, **Owner**, atau **Staff** dengan form kontekstual:
  - Admin/Owner: **Nama Usaha** + **PIN Approval Owner** (4 digit).
  - Staff: **Kode Workspace Owner** + **Posisi Tugas** (`Kasir Shift` / `Admin Gudang`).
- Menampilkan *role badge* aktif dan status koneksi *real-time* ke *Backend & Governance*.
- Latar grid + ilustrasi lokal; logo di kanan atas; tombol submit memakai `ButtonPrimary`.
- Sesi, pairing perangkat, dan guard role belum ada di server saat ini — wajib diintegrasikan sebelum produksi.

### 3.2 Sidebar Navigasi Ramping

Kelompok menu dan urutan sama dengan sidebar web (`navGroups`):

- **Workspace:** `Overview & Usage`
- **Operasional:** `Desktop Sync (.exe)`, `Approval Gate`, `Audit Log`
- **Pengaturan:** `Pengaturan Policy`

Footer sidebar: indikator kuota usage ringkas, toggle tema, dan tautan cepat `Buka Web Dashboard`. Badge jumlah antrean *Approval Gate* ditampilkan dengan aksen amber.

### 3.3 Overview & Usage (Workspace Agen)

Padanan `/workspace` di web:

- **WorkspaceHero:** identitas usaha (contoh: "Warung Bakso Berkah"), label status lokal & aman, dan status agen aktif.
- **SegmentedMetrics:** kartu KPI (total eksekusi agen, pemakaian token/kuota, sumber data lokal aktif, antrean Approval Gate). Angka memakai font label/tabular.
- **Input Tujuan (*Goal Input*) & Live Monitor:** kolom instruksi bahasa alami (mis. audit faktur jatuh tempo, cek anomali penjualan hari ini) dan panel progres *real-time* untuk tahapan *Orchestrator & Planner Agent*, *Memory & RAG*, serta *Specialist Agents* saat memanggil alat (`Database Query Tool`, `Interpretable Anomaly Pipeline Tool`, `Messaging / Notification API`, `Automated BDD Test Runner`).
- **DailyUsage:** grafik penggunaan harian *Token & Tool Calling* (padanan komponen Recharts web), termasuk estimasi biaya pay-as-you-go.
- **DesktopStatus:** ringkasan status sinkronisasi desktop (versi `.exe`, sumber lokal terbaca, waktu sinkron terakhir).
- **ApprovalGateWorkspace:** ringkasan tiket *Approval Gate* yang menunggu keputusan, dengan tautan ke modul `Approval Gate`.
- **RecentActivityWorkspace:** ringkasan riwayat aktivitas & audit trail terbaru.

### 3.4 Desktop Sync (.exe)

Padanan `/workspace/desktop-sync` di web:

- **DesktopAgentBridge:** status jembatan agen desktop ↔ *Backend & Governance* (terhubung, latensi, versi).
- **TelemetryStrip:** metrik telemetri sinkronisasi (baris terbaca, token terpakai, ukuran transfer).
- **FolderMapping (*Local Data Connector*):** daftar sumber lokal yang diizinkan — contoh data nyata di web: `C:\BISA\pos\kasir_umkm.db` (SQLite POS Utama, `tbl_transaksi`, `tbl_item`, 1.420 baris), `D:\Toko\Rekap\laporan_penjualan.xlsx` (Rekap Penjualan Excel, sheet `Harian`, `Stok`, 312 baris), `C:\BISA\faktur\faktur_pemasok.db` (Database Tagihan, `tbl_tagihan`, `tbl_vendor`, 89 faktur).
  - Aksi: tambah folder/berkas/database yang diizinkan, centang sumber aktif, status tiap sumber (`Aktif / Watching`, `Tersinkron`, `Dibatasi Policy`). Penambahan/penghapusan izin hanya untuk `admin`.
- **RecentSync:** tabel log sinkronisasi terbaru (waktu, sumber, jumlah baris, status, pesan galat bila ada).

### 3.5 Approval Gate (*Human-in-the-Loop*)

Padanan `/workspace/approval-gate` di web:

- Antrean tiket yang dijeda sebelum aksi berisiko tinggi dijalankan (contoh: "Anomali diskon manual 85% pada struk #TRX-892" dengan pemicu `Diskon Manual > 20%`; "Ajukan draf PO restock daging sapi (+20 kg)" dengan pemicu `Nilai PO > Rp 500.000`).
- Setiap tiket menampilkan agen asal, waktu, jumlah token, **pemicu gate**, **jejak penalaran (*reasoning trace*)**, draf payload aksi, dan rujukan data lokal yang dipakai.
- Alur keputusan: `1. Draf Agen AI` → `2. Validasi Aturan & Data` → `3. Keputusan PIN Owner`. Aksi memakai **PIN Owner 4 digit**.
- Tombol aksi: `Setujui` (`ButtonPrimary`), `Revisi` (`ButtonSecondary`), `Tolak` (`ButtonDanger`).
- **GateOtomation (Ambang Batas Pemicu Gate):** kartu aturan yang memicu gate (padanan `GateOtomation` web), mis. `Diskon Kasir > 20% per struk → Tahan struk & minta PIN Owner`, `Draf PO Pemasok > Rp 500.000`, broadcast WhatsApp di atas batas kontak.
- Tiket dari desktop dan web berbagi antrean yang sama di *Backend & Governance*: keputusan di salah satu sisi langsung tercermin di sisi lain.

### 3.6 Audit Log

Padanan `/workspace/audit-log` di web:

- **AuditSummaryStrip:** metrik ringkas (aktivitas 7 hari, estimasi biaya AI, integritas hash SHA-256 anti-edit manual, status sinkronisasi).
- **AuditTrail:** tabel riwayat eksekusi (waktu, aktor/agen, aksi, pemicu instruksi, validator keputusan, rincian usage, hash) dengan filter status `Semua` / `Disetujui` / `Ditahan` dan pencarian.
- `staff` hanya melihat log miliknya sendiri; `admin`/`owner` melihat seluruh log.

### 3.7 Pengaturan Policy

Padanan `/workspace/policy` di web, urutan kartu sama:

- **WorkspaceIdentity:** identitas usaha, status enkripsi lokal, jumlah agen aktif, indikator "Otoritas Penuh" dan "Integritas Hash".
- **GateRulesOtonom (Aturan Gate & Batas Otonomi):** berlaku ke seluruh agen, tiap aturan punya select nilai + switch aktif:
  - Batas Diskon Kasir — default `20% / struk` (opsi 10/20/30/50%), wajib PIN Owner.
  - Batas Nilai PO Pemasok — default `Rp 500.000` (opsi Rp 250.000 / 500.000 / 1.000.000), wajib PIN Owner.
  - Batas Broadcast WhatsApp — default `10 kontak` (opsi 5/10/25).
  - Kunci Mode Read-Only Lokal — badge `Terkunci` (anti ubah/hapus database Kasir).
  - Alert Biaya Harian (Pay-As-You-Go) — default `Rp 25.000/hr` (opsi Rp 15.000 / 25.000 / 50.000), notifikasi saja tanpa memutus layanan.
- **AccessRights (Hak Akses Peran / RBAC):** tabel peran × kolom izin (`Baca POS Lokal`: Penuh / Terbatas Shift / Stok Saja / Ditolak; `Approve Gate & PIN`: Butuh PIN Owner / Ditolak; `Ubah Policy`: Diizinkan / Ditolak). Peran awal: `Owner (Pak Budi)` (terkunci), `Kasir Shift`, `Admin Gudang`, plus tombol `Peran Baru` untuk menambah peran kustom.
- **CriticalSecurity (Keamanan PIN & Perangkat):** identitas perangkat (mis. `LAPTOP-KASIR-01`), status `PIN 4-Digit Aktif`, tombol `Ubah PIN Owner` (`ButtonSecondary`) dan `Putuskan Desktop` (`ButtonDanger`).

### 3.8 Sinkronisasi Telemetri & Audit

- Setiap pembacaan data lokal dan eksekusi alat wajib mengirim metrik *usage* serta jejak audit ke *Backend & Governance* agar langsung terpantau di Web Dashboard.
- Dialog/notifikasi *Approval Gate* harus muncul otomatis di GUI saat tiket baru masuk dari backend.

## 4. Alur Kerja Sistem (Selaras Web Dashboard)

Alur end-to-end yang sama berlaku di BISA Desktop (`gui`) dan Web Dashboard (`web/client`); detail halaman web ada di `web/AGENTS.md`.

**Alur 1 — Masuk & pemilihan peran:**

1. Login dengan email + kata sandi di layar login desktop atau `/login` (web).
2. Pilih peran **Admin**, **Owner**, atau **Staff** beserta form kontekstual di layar pairing desktop (`/select-role` di web): Admin/Owner isi Nama Usaha + PIN Approval Owner (4 digit); Staff isi Kode Workspace Owner + Posisi Tugas (`Kasir Shift` / `Admin Gudang`).
3. Masuk ke jendela utama desktop `Overview & Usage` (web: `/workspace`).
4. *Status prototype:* sesi, pairing perangkat, dan guard role belum ada di server; web saat ini submit login langsung ke `/workspace` dan `/select-role` berdiri sendiri. Alur target mewajibkan pemilihan peran sebelum workspace di kedua sisi.

**Alur 2 — Tujuan → agen → Approval Gate → audit (*Perceive–Reason–Act–Learn*):**

1. Pengguna (semua role) menginput tujuan operasional harian di desktop (`Overview & Usage` → *Goal Input*); web menampilkan workspace yang sama saat goal input tersedia.
2. *Orchestrator & Planner Agent*, *Memory & RAG*, dan *Specialist Agents* bekerja. Hanya desktop yang membaca data lokal via *Local Data Connector* (allowlist) dan mengirim ringkasan via REST API / WebSocket. Progres tampil *real-time* di desktop, sedangkan KPI, grafik usage, dan status desktop tampil di `/workspace` web.
3. Sebelum aksi berisiko (tulis/hapus database lokal, PO > ambang, diskon > ambang, broadcast WhatsApp > batas) agen dijeda; tiket *Approval Gate* dibuat di *Backend & Governance* dan muncul di kedua sisi.
4. `staff` hanya dapat **mengajukan**; `owner` (atau `admin` pada mode UMKM tunggal) memutuskan `Setujui` / `Revisi` / `Tolak` dengan PIN Owner 4 digit. Keputusan berlaku di desktop dan web.
5. Aksi yang disetujui dieksekusi desktop; metrik usage dan jejak audit (hash SHA-256) dikirim ke backend.
6. Web menampilkan hasil di `/workspace` (usage & aktivitas terbaru), `/workspace/approval-gate`, dan `/workspace/audit-log`; desktop menampilkan data yang sama di modul `Overview & Usage`, `Approval Gate`, dan `Audit Log`.

**Alur 3 — Konfigurasi policy & perangkat:**

- Aturan gate (`GateRulesOtonom`), hak akses peran (`AccessRights`), dan keamanan PIN/perangkat (`CriticalSecurity`) diatur di `Pengaturan Policy` (desktop) atau `/workspace/policy` (web), dan berlaku ke seluruh agen di kedua sisi.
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

## 5. Sistem Peran (RBAC — 3 Role, Selaras Web)

Peran kanonik sama dengan `/select-role` dan `/security` di web. Matriks modul:

| Modul | Admin | Owner | Staff |
| --- | --- | --- | --- |
| Login & input tujuan operasional harian | Ya | Ya | Ya |
| Lihat progres agen & hasil analisis data | Ya | Ya | Ya |
| Setujui / Revisi / Tolak di Approval Gate | Opsional* | Ya (utama) | Hanya ajukan |
| Atur batasan aturan (Policy Layers) | Ya | Ya | Tidak |
| Lihat Audit Trail & kuota usage | Ya | Ya | Terbatas (miliknya) |
| Koneksi API, database lokal, & kelola user | Ya | Opsional* | Tidak |

\* Opsional pada mode UMKM tunggal / sesuai konfigurasi.

- **`admin` (UMKM Mandiri / Pengelola Teknis):** akses penuh *policy layers*, *audit trail*, kuota usage, koneksi API/database lokal, dan manajemen user; dapat menambah/menghapus izin direktori & database di *Local Data Connector*; dapat memvalidasi *Approval Gate* pada mode UMKM tunggal.
- **`owner` (Pemilik Usaha dengan Tim/Staf):** otoritas utama *Approval Gate* (`Setujui`, `Revisi`, `Tolak` dengan PIN Owner), mengatur *policy layers*, memantau usage & anomali, memeriksa *audit trail*. Koneksi API/database lokal & kelola user opsional; kredensial API mentah dan konfigurasi infrastruktur bukan wewenang utama.
- **`staff` (Operator Harian / Kasir / Gudang):** memilih sumber data yang diizinkan, input tujuan operasional rutin, melihat progres & hasil analisis. Dapat **mengajukan** aksi ke *Approval Gate*, tetapi tombol `Setujui`/`Revisi`/`Tolak` pada aksi berisiko tinggi **dinonaktifkan** dan otomatis diteruskan ke antrean persetujuan *Owner* (desktop maupun Web Dashboard). **Dilarang** mengubah *policy layers*, koneksi API/database lokal, manajemen user; hanya boleh melihat *audit trail*/*usage* miliknya sendiri.
- **Penegakan:** pembatasan role di GUI hanya pengalaman pengguna. Validasi *role* wajib ditegakkan *Backend & Governance* pada setiap endpoint API/event WebSocket.
- **Catatan status FE:** sesi/role context nyata belum ada di web maupun GUI (web masih `isLoggedIn = false`, pemilihan role masih lokal); implementasi GUI tidak boleh mengandalkan pembatasan UI saja.

## 6. Aturan Teknis & Keamanan untuk AI Coding Agent

- **Sandbox Pembacaan Lokal (*Allowlist Only*):** Agen AI **hanya** diizinkan membaca berkas/database yang terdaftar eksplisit pada *Local Data Connector*. Tolak segala upaya *path traversal* atau akses ke direktori sistem di luar izin.
- **Wajib Jeda (*Pending Approval*):** Operasi tulis/hapus ke database lokal atau panggilan API eksternal permanen tidak boleh dieksekusi langsung sebelum status persetujuan diterima dari *Backend & Governance*. Mode read-only lokal menjadi default terkunci.
- **Pemisahan Tugas:** Hanya aplikasi desktop yang membaca berkas lokal pengguna; Web Dashboard tidak pernah membaca berkas lokal secara langsung dan hanya menerima ringkasan via REST API / WebSocket.
- **UI Non-Blocking:** Pemindaian berkas lokal, pembacaan database, dan komunikasi WebSocket berjalan secara *asynchronous* (thread/worker) agar GUI tidak *freeze* saat agen bekerja.
- **Auto-Reconnect:** Sediakan penyambungan ulang otomatis untuk WebSocket bila koneksi UMKM terputus (dengan backoff dan indikator status koneksi di header/sidebar).
- **Aset & Tema:** Simpan ilustrasi/logo lokal di dalam proyek GUI, render pixel art dengan `image-rendering: pixelated`, jangan memakai URL eksternal; dukung light/dark mode.
- **Gaya Kode UI:** Gunakan bahasa Indonesia untuk nama variabel/state lokal dan label UI; form terkontrol diinisialisasi kosong dengan placeholder; utamakan komponen reusable (tombol pixel, input, switch, select, tabel) daripada membuat ulang gaya di tiap modul.
- **Struktur Proyek:** Frontend React ada di `gui/src` (Vite), shell Tauri di `gui/src-tauri` (Cargo, edition 2024). Tambahkan dependensi GUI secara eksplisit di `Cargo.toml`/`package.json`; jangan menaruh logika baca berkas lokal di dalam kode UI — pisahkan lapisan konektor data, klien backend, dan komponen tampilan.
- **Format & Verifikasi:** Dari `gui/`, jalankan `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm run build`, dan `node scripts/screenshots.mjs` (verifikasi visual). Dari `gui/src-tauri/`, jalankan `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`, dan `cargo build`. Perintah menjalankan aplikasi ada di `gui/README.md`.
