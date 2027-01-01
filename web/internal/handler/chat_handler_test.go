package handler

import (
	"bytes"
	"context"
	"os"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gofiber/fiber/v2"
)

func providerToolMock(t *testing.T) *httptest.Server {
	t.Helper()
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/chat/completions" {
			http.NotFound(w, r)
			return
		}
		if r.Header.Get("Authorization") != "Bearer test-key" {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		var req struct {
			Messages []struct {
				Role       string `json:"role"`
				Content    string `json:"content"`
				ToolCallID string `json:"tool_call_id"`
			} `json:"messages"`
			Tools      []map[string]any `json:"tools"`
			ToolChoice any              `json:"tool_choice"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)

		// Sub-agent call (no tools).
		if len(req.Tools) == 0 {
			sys := req.Messages[0].Content
			content := "belum ada data"
			if strings.Contains(sys, "susun_aksi") {
				content = "draf pengingat tagihan siap (menunggu persetujuan Owner)"
			}
			_ = json.NewEncoder(w).Encode(map[string]any{
				"choices": []map[string]any{{"message": map[string]any{"content": content}}},
			})
			return
		}

		userText := ""
		for _, m := range req.Messages {
			if m.Role == "user" {
				userText = strings.ToLower(m.Content)
			}
		}
		toolResults := 0
		for _, m := range req.Messages {
			if m.Role == "tool" {
				toolResults++
			}
		}

		var msg map[string]any
		switch {
		case strings.Contains(userText, "halo"):
			msg = map[string]any{"role": "assistant", "content": "Halo! Ada yang bisa saya bantu?"}
		case strings.Contains(userText, "stok"):
			if toolResults == 0 {
				msg = toolCallMessage("call_1", "kumpulkan_data", `{"tujuan":"cek stok","data_dibutuhkan":"stok hampir habis"}`)
			} else {
				msg = map[string]any{"role": "assistant", "content": "Stok yang hampir habis: belum ada data."}
			}
		case strings.Contains(userText, "pengingat"):
			if toolResults == 0 {
				msg = toolCallMessage("call_1", "kumpulkan_data", `{"tujuan":"kumpulkan data tagihan","data_dibutuhkan":"tagihan jatuh tempo"}`)
			} else if toolResults == 1 {
				msg = toolCallMessage("call_2", "susun_aksi", `{"tujuan":"buat pengingat tagihan","data_pendukung":"belum ada data"}`)
			} else {
				msg = map[string]any{"role": "assistant", "content": "Draf pengingat tagihan sudah disiapkan dan menunggu persetujuan Owner."}
			}
		default:
			msg = map[string]any{"role": "assistant", "content": "Baik."}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"choices": []map[string]any{{"message": msg}},
		})
	}))
}

func toolCallMessage(id, name, args string) map[string]any {
	return map[string]any{
		"role":    "assistant",
		"content": "",
		"tool_calls": []map[string]any{
			{
				"id":       id,
				"type":     "function",
				"function": map[string]any{"name": name, "arguments": args},
			},
		},
	}
}

func newChatApp(h *ChatHandler) *fiber.App {
	app := fiber.New()
	app.Post("/api/v1/chat", h.Chat)
	app.Get("/api/v1/chat/models", h.Models)
	app.Post("/api/v1/chat/stream", h.ChatStream)
	return app
}

type chatResp struct {
	Success bool `json:"success"`
	Data    struct {
		Reply         string   `json:"reply"`
		Model         string   `json:"model"`
		ToolsCalled   []string `json:"tools_called"`
		NeedsApproval bool     `json:"needs_approval"`
		SubAgents     []struct {
			Name   string `json:"name"`
			Result string `json:"result"`
		} `json:"sub_agents"`
	} `json:"data"`
}

func jalankanChat(t *testing.T, app *fiber.App, teks string) chatResp {
	t.Helper()
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"messages": []map[string]string{{"role": "user", "content": teks}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := app.Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	var body chatResp
	if err := json.NewDecoder(resp.Body).Decode(&body); err != nil {
		t.Fatal(err)
	}
	if resp.StatusCode != 200 || !body.Success {
		t.Fatalf("chat gagal status=%d: %+v", resp.StatusCode, body)
	}
	return body
}

func TestToolCallingHalo5x(t *testing.T) {
	upstream := providerToolMock(t)
	defer upstream.Close()
	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	for i := 1; i <= 5; i++ {
		body := jalankanChat(t, newChatApp(h), "halo")
		t.Logf("run %d: tools=%v reply=%q", i, body.Data.ToolsCalled, body.Data.Reply)
		if len(body.Data.ToolsCalled) != 0 {
			t.Fatalf("run %d: halo harus 0 tool call, dapat %v", i, body.Data.ToolsCalled)
		}
		if body.Data.Reply == "" {
			t.Fatalf("run %d: jawaban kosong", i)
		}
	}
}

func TestToolCallingStok5x(t *testing.T) {
	upstream := providerToolMock(t)
	defer upstream.Close()
	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	for i := 1; i <= 5; i++ {
		body := jalankanChat(t, newChatApp(h), "stok apa yang hampir habis?")
		t.Logf("run %d: tools=%v", i, body.Data.ToolsCalled)
		if len(body.Data.ToolsCalled) != 1 || body.Data.ToolsCalled[0] != "kumpulkan_data" {
			t.Fatalf("run %d: mau [kumpulkan_data], dapat %v", i, body.Data.ToolsCalled)
		}
	}
}

func TestToolCallingPengingat5x(t *testing.T) {
	upstream := providerToolMock(t)
	defer upstream.Close()
	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	for i := 1; i <= 5; i++ {
		body := jalankanChat(t, newChatApp(h), "buat pengingat tagihan jatuh tempo")
		t.Logf("run %d: tools=%v needs_approval=%v", i, body.Data.ToolsCalled, body.Data.NeedsApproval)
		if len(body.Data.ToolsCalled) != 2 ||
			body.Data.ToolsCalled[0] != "kumpulkan_data" ||
			body.Data.ToolsCalled[1] != "susun_aksi" {
			t.Fatalf("run %d: mau [kumpulkan_data susun_aksi], dapat %v", i, body.Data.ToolsCalled)
		}
		if !body.Data.NeedsApproval {
			t.Fatalf("run %d: aksi berisiko harus menunggu persetujuan", i)
		}
		if body.Data.Reply == "" {
			t.Fatalf("run %d: jawaban akhir kosong", i)
		}
	}
}

func TestChatHandlerChatStream(t *testing.T) {
	upstream := providerToolMock(t)
	defer upstream.Close()
	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"messages": []map[string]string{{"role": "user", "content": "halo"}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat/stream", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := newChatApp(h).Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	buf := make([]byte, 8192)
	n, _ := resp.Body.Read(buf)
	body := string(buf[:n])
	if !strings.Contains(body, `"type":"done"`) {
		t.Fatalf("SSE tidak lengkap: %s", body)
	}
	if strings.Contains(body, "\ufffd") {
		t.Fatal("stream mengandung karakter rusak")
	}
}

func TestChatHandlerModels(t *testing.T) {
	h := NewChatHandler("", "http://example", "kenari-free", []string{"kenari-free", "model-lain"})
	resp, err := newChatApp(h).Test(httptest.NewRequest(http.MethodGet, "/api/v1/chat/models", nil))
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status = %d, mau 200", resp.StatusCode)
	}
}

func TestLocalToolListFiles(t *testing.T) {
	dir := t.TempDir()
	_ = os.WriteFile(dir+"/produk_stok.csv", []byte("nama,stok\nBakso,8\n"), 0o644)
	_ = os.WriteFile(dir+"/penjualan.csv", []byte("no_transaksi,total\n1,10000\n"), 0o644)

	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Messages []struct {
				Role    string `json:"role"`
				Content string `json:"content"`
			} `json:"messages"`
			Tools []map[string]any `json:"tools"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		hasToolResult := false
		for _, m := range req.Messages {
			if m.Role == "tool" {
				hasToolResult = true
			}
		}
		var msg map[string]any
		if len(req.Tools) > 0 && !hasToolResult {
			msg = toolCallMessage("call_list", "list_files", `{}`)
		} else {
			msg = map[string]any{"role": "assistant", "content": "File yang tersedia: penjualan.csv dan produk_stok.csv"}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"choices": []map[string]any{{"message": msg}}})
	}))
	defer upstream.Close()

	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	app := newChatApp(h)
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"folders":  []string{dir},
		"messages": []map[string]string{{"role": "user", "content": "kamu bisa baca file apa aja"}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := app.Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	var body chatResp
	_ = json.NewDecoder(resp.Body).Decode(&body)
	if len(body.Data.ToolsCalled) != 1 || body.Data.ToolsCalled[0] != "list_files" {
		t.Fatalf("mau list_files dipanggil, dapat %v", body.Data.ToolsCalled)
	}
	if !strings.Contains(body.Data.Reply, "penjualan.csv") {
		t.Fatalf("jawaban tidak menyebut file: %q", body.Data.Reply)
	}
}

func TestLocalToolCheckLowStock(t *testing.T) {
	dir := t.TempDir()
	_ = os.WriteFile(dir+"/produk_stok.csv", []byte("nama,stok_saat_ini,stok_minimum\nBakso Urat,8,10\nMi Ayam,12,5\n"), 0o644)

	var toolResult string
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Messages []struct {
				Role    string `json:"role"`
				Content string `json:"content"`
			} `json:"messages"`
			Tools []map[string]any `json:"tools"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		hasTool := false
		for _, m := range req.Messages {
			if m.Role == "tool" {
				hasTool = true
				toolResult = m.Content
			}
		}
		var msg map[string]any
		if len(req.Tools) > 0 && !hasTool {
			msg = toolCallMessage("c1", "check_low_stock", `{"file":"produk_stok.csv","stock_column":"stok_saat_ini","min_column":"stok_minimum"}`)
		} else {
			msg = map[string]any{"role": "assistant", "content": "Stok rendah: " + toolResult}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"choices": []map[string]any{{"message": msg}}})
	}))
	defer upstream.Close()

	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	app := newChatApp(h)
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"folders":  []string{dir},
		"messages": []map[string]string{{"role": "user", "content": "stok apa yang hampir habis?"}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := app.Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	var body chatResp
	_ = json.NewDecoder(resp.Body).Decode(&body)
	if !strings.Contains(body.Data.Reply, "Bakso Urat") {
		t.Fatalf("jawaban harus memuat produk stok rendah: %q", body.Data.Reply)
	}
	if strings.Contains(body.Data.Reply, "Mi Ayam") {
		t.Fatalf("Mi Ayam stoknya cukup, tidak boleh masuk low stock: %q", body.Data.Reply)
	}
}

func TestLocalToolWithoutFolders(t *testing.T) {
	var toolResult string
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Messages []struct {
				Role    string `json:"role"`
				Content string `json:"content"`
			} `json:"messages"`
			Tools []map[string]any `json:"tools"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		hasTool := false
		for _, m := range req.Messages {
			if m.Role == "tool" {
				hasTool = true
				toolResult = m.Content
			}
		}
		var msg map[string]any
		if len(req.Tools) > 0 && !hasTool {
			msg = toolCallMessage("c1", "list_files", `{}`)
		} else {
			msg = map[string]any{"role": "assistant", "content": "Hasil: " + toolResult}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"choices": []map[string]any{{"message": msg}}})
	}))
	defer upstream.Close()
	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	app := newChatApp(h)
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"messages": []map[string]string{{"role": "user", "content": "file apa saja?"}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := app.Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	var body chatResp
	_ = json.NewDecoder(resp.Body).Decode(&body)
	if !strings.Contains(body.Data.Reply, "belum ada folder") {
		t.Fatalf("harus mengembalikan pesan belum ada folder: %q", body.Data.Reply)
	}
}

func TestRunAgentContextCanceled(t *testing.T) {
	upstream := providerToolMock(t)
	defer upstream.Close()
	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	res := h.runAgent(ctx, "kenari-free", chatRequest{
		Messages: []chatMessage{{Role: "user", Content: "halo"}},
	}, func(map[string]any) {})
	if !strings.Contains(res.reply, "dihentikan") {
		t.Fatalf("jawaban harus menyatakan dihentikan: %q", res.reply)
	}
}

func TestChatStreamUpstreamError(t *testing.T) {
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusInternalServerError)
		_, _ = w.Write([]byte(`{"error":{"message":"upstream mati"}}`))
	}))
	defer upstream.Close()
	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	raw, _ := json.Marshal(map[string]any{
		"mode":     "chat",
		"messages": []map[string]string{{"role": "user", "content": "halo"}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat/stream", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := newChatApp(h).Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	buf := make([]byte, 8192)
	n, _ := resp.Body.Read(buf)
	body := string(buf[:n])
	if !strings.Contains(body, `"type":"error"`) {
		t.Fatalf("harus mengirim event error: %s", body)
	}
}

func TestRetryLLMSekali(t *testing.T) {
	var calls int
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls++
		if calls == 1 {
			w.WriteHeader(http.StatusInternalServerError)
			_, _ = w.Write([]byte(`{"error":{"message":"gagal sementara"}}`))
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"choices": []map[string]any{{"message": map[string]any{"content": "berhasil setelah retry"}}},
		})
	}))
	defer upstream.Close()
	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	body := jalankanChat(t, newChatApp(h), "halo")
	if body.Data.Reply != "berhasil setelah retry" {
		t.Fatalf("retry gagal: %q", body.Data.Reply)
	}
	if calls != 2 {
		t.Fatalf("mau 2 panggilan (1 gagal + 1 retry), dapat %d", calls)
	}
}
