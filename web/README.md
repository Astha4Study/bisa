# bisa — web

Backend HTTP API Go + Fiber v2 di root folder ini (backend-first), dengan frontend React (Rsbuild) di `client/`.

Semua perintah di README ini dijalankan dari folder `web/`.

## Struktur Server

```
.
├── cmd/api/main.go              # entrypoint: load config, start server, graceful shutdown
├── internal/
│   ├── config/config.go         # semua konfigurasi dari env (default aman)
│   ├── handler/                 # HTTP layer: parse request, validasi, panggil service
│   │   ├── health_handler.go
│   │   └── user_handler.go
│   ├── middleware/error.go      # ErrorHandler global -> response JSON konsisten
│   ├── model/user.go            # entity/domain
│   ├── repository/              # akses data (contoh: in-memory, ganti DB di sini)
│   │   └── user_repository.go
│   ├── router/router.go         # composition root: middleware, wiring, routes
│   └── service/                 # business logic
│       └── user_service.go
├── pkg/
│   ├── response/response.go     # envelope response standar (OK/Created/Fail)
│   └── validator/validator.go   # wrapper go-playground/validator
├── client/                      # frontend React + Rsbuild (lihat client/README.md)
├── .env.example
└── go.mod
```

Alur request: **router → handler → service → repository → model**. Handler tidak pernah menyentuh repository, dan service tidak tahu soal HTTP.

## Menjalankan

```bash
cp .env.example .env        # opsional, semua nilai punya default
go run ./cmd/api            # http://localhost:8080
go test ./...               # jalankan test
go build -o bin/api ./cmd/api
```

## Endpoint

| Method | Path | Keterangan |
| --- | --- | --- |
| GET | `/health` | liveness probe |
| GET | `/ready` | readiness probe |
| GET | `/api/v1/users` | list user |
| GET | `/api/v1/devices` | daftar perangkat/sesi aktif milik pengguna |
| POST | `/api/v1/devices` | tandai sesi saat ini sebagai perangkat desktop/web |
| DELETE | `/api/v1/devices/:id` | cabut sesi perangkat lain |
| POST | `/api/v1/users` | buat user |
| GET | `/api/v1/users/:id` | detail user |
| PUT | `/api/v1/users/:id` | update user (replace) |
| DELETE | `/api/v1/users/:id` | hapus user (204) |

Contoh:

```bash
curl -X POST http://localhost:8080/api/v1/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Budi Santoso","email":"budi@example.com","age":25}'
```

Semua response memakai envelope yang sama:

```json
// sukses
{ "success": true, "data": { "id": "..." }, "request_id": "..." }

// gagal
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "validation failed",
    "details": [{ "field": "email", "message": "must be a valid email address" }]
  },
  "request_id": "..."
}
```

## Middleware yang Terpasang

`requestid` → `recover` (panic ditangkap, jadi 500 JSON) → `logger` → `helmet` → `cors` → `compress` → `limiter` (per sesi bearer tervalidasi; header hilang/tidak valid memakai IP; `/health` dan `/ready` dikecualikan).

`ErrorHandler` global (`internal/middleware/error.go`) adalah satu-satunya tempat error diubah menjadi response; error tak terduga di-log beserta request id dan tidak dibocorkan ke client. Semua error 4xx/5xx tetap berbentuk JSON.

## Frontend

Jika `client/dist/index.html` ada (hasil `pnpm build` di `client/`), server Go otomatis menyajikan file statis dan fallback SPA ke `index.html` untuk route non-`/api`. Matikan lewat `SERVE_CLIENT=false` saat dev jika frontend jalan di Rsbuild dev server (`http://localhost:3000`, sudah diizinkan CORS default).

## Konfigurasi

Lihat `.env.example`. Ringkasnya: `APP_ENV`, `HOST`, `PORT`, `READ_TIMEOUT`, `WRITE_TIMEOUT`, `IDLE_TIMEOUT`, `SHUTDOWN_TIMEOUT`, `BODY_LIMIT_MB`, `CORS_ALLOW_ORIGINS`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW`, `SERVE_CLIENT`, `CLIENT_DIST`.

## Menambah Fitur Baru

Ikuti pola yang sama seperti `user`:
1. `internal/model` — entity
2. `internal/repository` — interface + implementasi
3. `internal/service` — input struct, error domain, interface + implementasi
4. `internal/handler` — request struct (tag `validate`), validasi, mapping error domain ke HTTP
5. `internal/router` — daftarkan route di grup `/api/v1`

Untuk ganti database, cukup buat implementasi baru `UserRepository` lalu tukar di `registerAPI` (`internal/router/router.go`) tanpa mengubah handler/service.
