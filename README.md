# bisa

Monorepo aplikasi **bisa**:

- [`web/`](web/README.md) — Web app: backend HTTP API Go + Fiber v2 di root folder (backend-first), frontend React + Rsbuild di `web/client/`.
- [`gui/`](gui/README.md) — Aplikasi desktop Rust (Cargo) di `gui/`.

## Struktur

```
.
├── web/     # Go backend + Rsbuild frontend
│   ├── cmd/, internal/, pkg/
│   ├── client/
│   └── go.mod
└── gui/     # Rust Cargo project
    ├── src/
    └── Cargo.toml
```

## Menjalankan

```bash
# backend (dari web/)
cd web
go run ./cmd/api
go test ./...

# frontend (dari web/client/)
cd client
pnpm install
pnpm dev

# gui (dari gui/)
cd gui
cargo run
```
