# bisa — gui

Aplikasi desktop **BISA Desktop** (Tauri v2 + React 19 + Tailwind CSS v4).
UI mengikuti sistem desain `web/client` (token shadcn, font lokal, latar grid
arsitektural, tombol pixel, ilustrasi pixel art lokal) dengan shell ala Docker
Desktop (top bar, sidebar berkelompok, status bar "Agen berjalan").

Alur utama: aplikasi langsung terbuka di **Chat Agent** (halaman chat ala
Claude: sapaan di tengah + kartu input, `+`, toggle Chat/Agen, label model,
mic/kirim, riwayat chat di sidebar). Semua interface dapat dibuka **tanpa
login** (mode tamu, banner "Mode tamu" di halaman). Belum ada layar login di desktop —
semua aksi tulis dinonaktifkan pada mode ini karena belum ada backend. Halaman: `Chat Agent`, `Overview & Usage`, `Kasir POS`,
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
pnpm test                 # Vitest + Testing Library (TDD, 34 test)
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
- **Tanpa login (UI-only)**: seluruh interface langsung terbuka sebagai tamu;
  layar login/pilih peran sudah dihapus dari desktop karena login hanya
  tersedia di versi web. Aksi tulis (approve/tolak gate, ubah policy, kelola
  sumber lokal) dinonaktifkan pada mode tamu.
- Validasi role di UI hanya pengalaman pengguna. Penegakan RBAC tetap wajib di
  backend.
- Pembatasan RBAC yang sudah tampil di UI: staff tidak dapat memutuskan
  Approval Gate, mengubah Policy, menautkan sumber lokal, dan hanya melihat
  Audit Log miliknya sendiri.
