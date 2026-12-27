# bisa — gui

Aplikasi desktop **BISA Desktop** (Tauri v2 + React 19 + Tailwind CSS v4).
UI mengikuti sistem desain `web/client` (token shadcn, font lokal, latar grid
arsitektural, tombol pixel, ilustrasi pixel art lokal) dengan shell ala Docker
Desktop (top bar, sidebar berkelompok, status bar "Agen berjalan").

Alur utama: aplikasi langsung terbuka di **Chat Agent** (halaman chat ala
Claude: sapaan di tengah + kartu input, `+`, toggle Chat/Agen, label model,
mic/kirim, riwayat chat di sidebar). Semua interface dapat dibuka **tanpa
login** (mode tamu, banner "Mode tamu" di halaman). Di aplikasi Tauri, tombol **Masuk**
membuka halaman login web (`http://localhost:5173/login?desktop=1`) di browser
(Docker Desktop–style). Setelah login, web mengirim token lewat deep-link
`bisa://auth?token=...`; desktop memverifikasinya lewat `/api/v1/auth/me`, lalu
menyimpan sesi. Di preview browser biasa (tanpa Tauri), tombol Masuk memakai
formulir login dalam aplikasi. `Keluar` memanggil `/api/v1/auth/logout`.
Halaman Policy memuat daftar anggota & undangan asli dari `/api/v1/users` dan
`/api/v1/invitations`. Halaman: `Chat Agent`, `Overview & Usage`, `Kasir POS`,
`Desktop Sync (.exe)`, `Approval Gate`, `Audit Log`, `Pengaturan Policy`.

## Struktur

```
gui/
├── src/                     # Frontend React (Vite)
│   ├── screens/             # Login, SelectRole, Workspace + halaman workspace
│   ├── components/          # Tombol pixel, Logo, ThemeSwitcher, primitif shadcn
│   ├── lib/                 # Logika murni: RBAC, validasi auth, gate, nav, tema
│   └── assets/              # Logo & ilustrasi pixel lokal (tanpa URL eksternal)
├── src-tauri/               # Shell Rust Tauri v2
│   ├── src/main.rs
│   ├── tauri.conf.json
│   ├── Cargo.toml
│   └── icons/
├── scripts/screenshots.mjs  # Jalankan UI di Edge headless, simpan tangkapan layar
├── screenshots/             # Hasil skrip (tidak di-commit)
├── vite.config.ts           # Dev server :5174 + Vitest (jsdom)
└── package.json
```

## Menjalankan

Dari folder `gui/`:

```bash
pnpm install
pnpm tauri dev      # jalankan aplikasi desktop (Vite dev server + window Tauri)
pnpm dev            # hanya dev server frontend (http://localhost:5174)
```

## Verifikasi

```bash
pnpm test                 # Vitest + Testing Library (TDD, 48 test)
pnpm exec tsc --noEmit    # typecheck
pnpm run build            # build frontend ke dist/
node scripts/screenshots.mjs   # tangkapan layar tiap modul ke screenshots/
```

Untuk Rust (dari `src-tauri/`):

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
cargo build
```

## Catatan status

- **UI masih prototype**: data di tiap halaman statis; belum ada REST API /
  WebSocket ke Backend & Governance. `/login`, pairing perangkat, dan guard
  peran masih state lokal.
- **Terhubung ke backend**: tamu tetap bisa menjelajah semua halaman; login
  email + kata sandi memakai API asli (tanpa redirect browser). Chat Agent
  masih memakai balasan lokal karena backend belum punya endpoint chat.
- Validasi role di UI hanya pengalaman pengguna. Penegakan RBAC tetap wajib di
  backend.
- Pembatasan RBAC yang sudah tampil di UI: staff tidak dapat memutuskan
  Approval Gate, mengubah Policy, menautkan sumber lokal, dan hanya melihat
  Audit Log miliknya sendiri.
