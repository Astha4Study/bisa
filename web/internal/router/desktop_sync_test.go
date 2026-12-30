package router_test

import (
	"encoding/json"
	"net/http"
	"testing"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/model"
)

func TestDesktopSyncEndpoints(t *testing.T) {
	app := newTestApp(t)
	owner := registerOwner(t, app, "desktop@example.com")

	// Kosong di awal.
	resp, body := doAuthRequest(t, app, http.MethodGet, "/api/v1/desktop/sources", "", owner.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("list sources: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var sources []model.DesktopSource
	if err := json.Unmarshal(body.Data, &sources); err != nil {
		t.Fatalf("decode sources: %v", err)
	}
	if len(sources) != 0 {
		t.Fatalf("want 0 sources, got %d", len(sources))
	}

	// Simpan satu sumber.
	payload := `{"sources":[{"id":"","folder":"C:\\BISA\\pos\\","file_name":"kasir.db","file_path":"C:\\BISA\\pos\\kasir.db","kind":"Database SQLite","schema":"tbl_transaksi","rows":12,"enabled":true}]}`
	resp, body = doAuthRequest(t, app, http.MethodPost, "/api/v1/desktop/sources", payload, owner.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("save sources: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	if err := json.Unmarshal(body.Data, &sources); err != nil {
		t.Fatalf("decode saved sources: %v", err)
	}
	if len(sources) != 1 || sources[0].FileName != "kasir.db" {
		t.Fatalf("unexpected sources: %+v", sources)
	}

	// Tambah log lalu baca ulang.
	logPayload := `{"logs":[{"source":"kasir.db","folder":"C:\\BISA\\pos\\","change":"Sinkronisasi manual","detail":"12 baris","status":"Berhasil","duration_ms":14,"size_bytes":42}]}`
	resp, body = doAuthRequest(t, app, http.MethodPost, "/api/v1/desktop/logs", logPayload, owner.Token)
	if resp.StatusCode != fiber.StatusNoContent {
		t.Fatalf("add logs: want 204, got %d (%+v)", resp.StatusCode, body.Error)
	}
	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/desktop/logs", "", owner.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("list logs: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var logs []model.DesktopSyncLog
	if err := json.Unmarshal(body.Data, &logs); err != nil {
		t.Fatalf("decode logs: %v", err)
	}
	if len(logs) != 1 || logs[0].Source != "kasir.db" {
		t.Fatalf("unexpected logs: %+v", logs)
	}

	// Hapus sumber.
	resp, body = doAuthRequest(t, app, http.MethodDelete, "/api/v1/desktop/sources/"+sources[0].ID, "", owner.Token)
	if resp.StatusCode != fiber.StatusNoContent {
		t.Fatalf("delete source: want 204, got %d (%+v)", resp.StatusCode, body.Error)
	}
}
