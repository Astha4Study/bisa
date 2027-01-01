package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"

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

func TestChatStreamWhatsAppDrafts(t *testing.T) {
	dir := t.TempDir()
	csv := "pelanggan,no_wa,tagihan,status\nIbu Sari,0812-3456-7890,850000,belum\nPak Budi,+62 812 9999 8888,500000,belum\n"
	if err := os.WriteFile(filepath.Join(dir, "piutang.csv"), []byte(csv), 0o644); err != nil {
		t.Fatal(err)
	}
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Messages []struct {
				Role string `json:"role"`
			} `json:"messages"`
			Tools []map[string]any `json:"tools"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		hasTool := false
		for _, m := range req.Messages {
			if m.Role == "tool" {
				hasTool = true
			}
		}
		var msg map[string]any
		if len(req.Tools) > 0 && !hasTool {
			msg = toolCallMessage("wa1", "whatsapp_drafts", `{"file":"piutang.csv","template":"Halo {nama}, tagihan {tagihan} belum dibayar.","filter_column":"status","filter_value":"belum"}`)
		} else {
			msg = map[string]any{"role": "assistant", "content": "Draf WhatsApp siap dikirim."}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"choices": []map[string]any{{"message": msg}}})
	}))
	defer upstream.Close()

	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"folders":  []string{dir},
		"messages": []map[string]string{{"role": "user", "content": "kirim pengingat whatsapp ke pelanggan yang belum bayar"}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat/stream", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := newChatApp(h).Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	b, _ := io.ReadAll(resp.Body)
	body := string(b)
	if !strings.Contains(body, `"type":"done"`) {
		t.Fatalf("SSE tidak lengkap: %s", body)
	}
	if !strings.Contains(body, `"whatsapp"`) || !strings.Contains(body, `"status":"ok"`) {
		t.Fatalf("event done harus memuat draf WhatsApp: %s", body)
	}
	if !strings.Contains(body, "https://wa.me/6281234567890?text=") {
		t.Fatalf("tautan wa.me nomor 62 tidak ditemukan: %s", body)
	}
	if strings.Contains(body, "Ibu Sari, tagihan {tagihan}") {
		t.Fatalf("template belum diisi: %s", body)
	}
}

func TestChatStreamWhatsAppFallbackSaatModelTidakPanggilTool(t *testing.T) {
	dir := t.TempDir()
	csv := "Pemberi Utang,No. WhatsApp (contoh),Jumlah Utang (Rp),Total Dibayar,Sisa Utang,Status\n" +
		"Siti,0812-3456-7890,1000000,150000,850000,Belum Lunas\n" +
		"Budi,+62 812 9999 8888,500000,500000,0,Lunas\n" +
		"Tanpa Nomor,,200000,0,200000,Belum Lunas\n"
	if err := os.WriteFile(filepath.Join(dir, "Catatan_Utang_2027_isi.csv"), []byte(csv), 0o644); err != nil {
		t.Fatal(err)
	}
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
			}
		}
		var msg map[string]any
		// Model hanya membaca file, tidak memanggil whatsapp_drafts.
		if len(req.Tools) > 0 && !hasTool {
			msg = toolCallMessage("p1", "preview_rows", `{"file":"Catatan_Utang_2027_isi.csv","limit":3}`)
		} else {
			msg = map[string]any{"role": "assistant", "content": "Berikut tombol-tombol siap kirim. Klik salah satu tautan di bawah ini: https://wa.me/6281234567890 Siti (Utang: Rp850000)"}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"choices": []map[string]any{{"message": msg}}})
	}))
	defer upstream.Close()

	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"folders":  []string{dir},
		"messages": []map[string]string{{"role": "user", "content": "berikan template whatsapp untuk mengingatkan utang pelanggan"}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat/stream", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := newChatApp(h).Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	b, _ := io.ReadAll(resp.Body)
	body := string(b)
	if !strings.Contains(body, `"whatsapp"`) || !strings.Contains(body, `"status":"ok"`) {
		t.Fatalf("fallback harus mengirim draf WhatsApp ke GUI walau model tidak memanggil tool: %s", body)
	}
	if !strings.Contains(body, `"nama":"Siti"`) || !strings.Contains(body, `https://wa.me/6281234567890?text=`) {
		t.Fatalf("draf harus memakai nama & nomor dari data: %s", body)
	}
	if !strings.Contains(body, "850000") {
		t.Fatalf("template harus terisi sisa utang: %s", body)
	}
	if !strings.Contains(body, `"missing_number":1`) {
		t.Fatalf("baris tanpa nomor harus dihitung: %s", body)
	}
	if !strings.Contains(body, `"total_amount":850000`) {
		t.Fatalf("total sisa utang penerima valid harus dikirim ke GUI: %s", body)
	}
	if strings.Contains(body, "Klik salah satu tautan") || strings.Contains(body, "Berikut tombol-tombol") {
		t.Fatalf("jawaban teks berisi daftar tautan/tombol harus diganti ringkasan bersih: %s", body)
	}
	if !strings.Contains(body, "Kirim WhatsApp") {
		t.Fatalf("jawaban akhir harus mengarahkan ke tombol kartu WhatsApp: %s", body)
	}
}

func TestChatStreamAutoCompactTidakMengirimRequestOverflow(t *testing.T) {
	t.Setenv("AI_CONTEXT_WINDOW", "10000")
	t.Setenv("AI_OUTPUT_TOKENS", "1000")
	dir := t.TempDir()
	var b strings.Builder
	b.WriteString("id,nama,keterangan\n")
	for i := 0; i < 60; i++ {
		b.WriteString(fmt.Sprintf("%d,Pelanggan %d,%s\n", i, i, strings.Repeat("data panjang ", 16)))
	}
	if err := os.WriteFile(filepath.Join(dir, "besar.csv"), []byte(b.String()), 0o644); err != nil {
		t.Fatal(err)
	}

	const window = 10000
	const outputReserve = 1000
	margin := int(0.05 * float64(window))
	inputBudget := window - outputReserve - margin // 8500

	sawOverflow := false
	requestCount := 0
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Messages []chatMessage   `json:"messages"`
			Tools    json.RawMessage `json:"tools"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		estimasi := tokenMessages(req.Messages) + estimateTokens(string(req.Tools))
		if estimasi > inputBudget {
			sawOverflow = true
			w.WriteHeader(http.StatusBadRequest)
			_ = json.NewEncoder(w).Encode(map[string]any{
				"error": map[string]any{"message": "This model's maximum context length is 10000 tokens"},
			})
			return
		}
		requestCount++
		var msg map[string]any
		if requestCount <= 4 {
			msg = toolCallMessage(fmt.Sprintf("r%d", requestCount), "read_rows", `{"file":"besar.csv","offset":0,"limit":50}`)
		} else {
			msg = map[string]any{"role": "assistant", "content": "Selesai cek data."}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"choices": []map[string]any{{"message": msg}}})
	}))
	defer upstream.Close()

	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"folders":  []string{dir},
		"messages": []map[string]string{{"role": "user", "content": "baca data besar berulang"}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat/stream", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := newChatApp(h).Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	bodyBytes, _ := io.ReadAll(resp.Body)
	body := string(bodyBytes)
	if sawOverflow {
		t.Fatalf("auto compaction harus terpicu sebelum request melewati %d token", inputBudget)
	}
	if strings.Contains(body, `"type":"error"`) {
		t.Fatalf("stream tidak boleh error karena context overflow: %s", body)
	}
	if !strings.Contains(body, "Selesai cek data.") {
		t.Fatalf("jawaban akhir tidak ditemukan: %s", body)
	}
}

func TestChatStreamWhatsAppTanpaNomor(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "pelanggan.csv"), []byte("pelanggan,tagihan\nIbu Sari,850000\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Messages []struct {
				Role string `json:"role"`
			} `json:"messages"`
			Tools []map[string]any `json:"tools"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		hasTool := false
		for _, m := range req.Messages {
			if m.Role == "tool" {
				hasTool = true
			}
		}
		var msg map[string]any
		if len(req.Tools) > 0 && !hasTool {
			msg = toolCallMessage("wa2", "whatsapp_drafts", `{"file":"pelanggan.csv","template":"Halo {nama}"}`)
		} else {
			msg = map[string]any{"role": "assistant", "content": "Nomor WhatsApp tidak ditemukan di data."}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"choices": []map[string]any{{"message": msg}}})
	}))
	defer upstream.Close()

	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"folders":  []string{dir},
		"messages": []map[string]string{{"role": "user", "content": "kirim whatsapp ke pelanggan"}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat/stream", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := newChatApp(h).Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	b, _ := io.ReadAll(resp.Body)
	body := string(b)
	if !strings.Contains(body, `"status":"no_number"`) {
		t.Fatalf("status no_number harus dikirim ke GUI: %s", body)
	}
	if strings.Contains(body, "https://wa.me/") {
		t.Fatalf("tidak boleh ada tautan wa.me saat nomor tidak ada: %s", body)
	}
}

func TestPertanyaanSederhanaTanpaSubAgent(t *testing.T) {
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
	b, _ := io.ReadAll(resp.Body)
	body := string(b)
	if strings.Contains(body, `"type":"agent_status"`) {
		t.Fatalf("pertanyaan sederhana tanpa tool tidak boleh spawn sub-agent: %s", body)
	}

	nonStream := jalankanChat(t, newChatApp(h), "halo")
	if len(nonStream.Data.SubAgents) != 0 {
		t.Fatalf("pertanyaan sederhana tidak boleh menghasilkan sub-agent: %+v", nonStream.Data.SubAgents)
	}
}

func TestSubAgentDibuatUntukSetiapToolData(t *testing.T) {
	dir := t.TempDir()
	csv := "nama,no_wa,sisa_utang,status\nSiti,081200000002,750000,Belum Lunas\nAgus,081200000003,400000,Belum Lunas\n"
	if err := os.WriteFile(filepath.Join(dir, "utang.csv"), []byte(csv), 0o644); err != nil {
		t.Fatal(err)
	}
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Messages []struct {
				Role string `json:"role"`
			} `json:"messages"`
			Tools []map[string]any `json:"tools"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		hasTool := false
		for _, m := range req.Messages {
			if m.Role == "tool" {
				hasTool = true
			}
		}
		var msg map[string]any
		if len(req.Tools) > 0 && !hasTool {
			msg = map[string]any{
				"role":    "assistant",
				"content": "",
				"tool_calls": []map[string]any{
					{"id": "t1", "type": "function", "function": map[string]any{"name": "aggregate_data", "arguments": `{"file":"utang.csv","group_by":"nama","column":"sisa_utang","op":"sum","order":"desc","limit":5}`}},
					{"id": "t2", "type": "function", "function": map[string]any{"name": "whatsapp_drafts", "arguments": `{"file":"utang.csv","template":"Halo {nama}, sisa utang Rp{sisa_utang}"}`}},
				},
			}
		} else {
			msg = map[string]any{"role": "assistant", "content": "Selesai."}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"choices": []map[string]any{{"message": msg}}})
	}))
	defer upstream.Close()

	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"folders":  []string{dir},
		"messages": []map[string]string{{"role": "user", "content": "yang utang paling banyak siapa dan buatkan template whatsapp"}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := newChatApp(h).Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	var body chatResp
	if err := json.NewDecoder(resp.Body).Decode(&body); err != nil {
		t.Fatal(err)
	}
	if len(body.Data.SubAgents) != 2 {
		t.Fatalf("dua tool data harus menghasilkan dua sub-agent, dapat %+v", body.Data.SubAgents)
	}
	names := map[string]bool{}
	for _, sa := range body.Data.SubAgents {
		names[sa.Name] = true
	}
	if !names["Pengumpul Data"] || !names["Penyusun Aksi"] {
		t.Fatalf("sub-agent harus memakai peran Pengumpul Data dan Penyusun Aksi, dapat %+v", body.Data.SubAgents)
	}
}

func TestFallbackWhatsAppUtangTerbesarSatuPenerima(t *testing.T) {
	dir := t.TempDir()
	csv := "nama,no_wa,sisa_utang,status\n" +
		"Siti,081200000002,750000,Belum Lunas\n" +
		"Agus,081200000003,1200000,Belum Lunas\n" +
		"Budi,081200000004,500000,Belum Lunas\n"
	if err := os.WriteFile(filepath.Join(dir, "Catatan_Utang.csv"), []byte(csv), 0o644); err != nil {
		t.Fatal(err)
	}
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Messages []struct {
				Role string `json:"role"`
			} `json:"messages"`
			Tools []map[string]any `json:"tools"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		hasTool := false
		for _, m := range req.Messages {
			if m.Role == "tool" {
				hasTool = true
			}
		}
		var msg map[string]any
		if len(req.Tools) > 0 && !hasTool {
			msg = toolCallMessage("p1", "preview_rows", `{"file":"Catatan_Utang.csv","limit":3}`)
		} else {
			msg = map[string]any{"role": "assistant", "content": "Siti adalah yang utangnya paling banyak."}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"choices": []map[string]any{{"message": msg}}})
	}))
	defer upstream.Close()

	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"folders":  []string{dir},
		"messages": []map[string]string{{"role": "user", "content": "yang utang paling banyak siapa 1 aja bikinkan chat whatsapp nya"}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat/stream", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := newChatApp(h).Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	b, _ := io.ReadAll(resp.Body)
	body := string(b)
	if !strings.Contains(body, `"status":"ok"`) || !strings.Contains(body, `"shown":1`) {
		t.Fatalf("fallback harus membuat 1 draf WhatsApp: %s", body)
	}
	if !strings.Contains(body, `"nama":"Agus"`) || strings.Contains(body, `"nama":"Siti"`) {
		t.Fatalf("penerima harus utang terbesar saja (Agus): %s", body)
	}
	if !strings.Contains(body, `"total_amount":1200000`) || !strings.Contains(body, `"total":1`) {
		t.Fatalf("total harus hanya penerima terpilih: %s", body)
	}
	if strings.Contains(body, "{sum") || strings.Contains(body, "{Sisa") {
		t.Fatalf("placeholder template tidak boleh tersisa: %s", body)
	}
	if !strings.Contains(body, "Agus") || !strings.Contains(body, "Kirim WhatsApp") {
		t.Fatalf("jawaban akhir harus menyebut Agus dan mengarah ke kartu: %s", body)
	}
}

func TestToolDataBerjalanParalelDanStreamBertahap(t *testing.T) {
	dir := t.TempDir()
	csv := "nama,no_wa,sisa_utang,status\nSiti,081200000002,750000,Belum Lunas\nAgus,081200000003,1200000,Belum Lunas\n"
	if err := os.WriteFile(filepath.Join(dir, "utang.csv"), []byte(csv), 0o644); err != nil {
		t.Fatal(err)
	}
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Messages []struct {
				Role string `json:"role"`
			} `json:"messages"`
			Tools []map[string]any `json:"tools"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		hasTool := false
		for _, m := range req.Messages {
			if m.Role == "tool" {
				hasTool = true
			}
		}
		var msg map[string]any
		if len(req.Tools) > 0 && !hasTool {
			msg = map[string]any{
				"role":    "assistant",
				"content": "",
				"tool_calls": []map[string]any{
					{"id": "p1", "type": "function", "function": map[string]any{"name": "preview_rows", "arguments": `{"file":"utang.csv","limit":1}`}},
					{"id": "p2", "type": "function", "function": map[string]any{"name": "whatsapp_drafts", "arguments": `{"file":"utang.csv","template":"Halo {nama}, sisa utang Rp{sum(Sisa Utang)}"}`}},
				},
			}
		} else {
			msg = map[string]any{"role": "assistant", "content": "Selesai."}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"choices": []map[string]any{{"message": msg}}})
	}))
	defer upstream.Close()

	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"folders":  []string{dir},
		"messages": []map[string]string{{"role": "user", "content": "utang paling banyak 1 aja whatsapp"}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat/stream", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := newChatApp(h).Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()

	type ev struct {
		Type   string `json:"type"`
		ID     string `json:"id"`
		Status string `json:"status"`
	}
	seenStart := map[string]int{}
	seenDone := map[string]int{}
	idx := 0
	doneArrivedWhileToolsPending := false
	bodyBytes, _ := io.ReadAll(resp.Body)
	for _, line := range strings.Split(string(bodyBytes), "\n") {
		line = strings.TrimSpace(line)
		if !strings.HasPrefix(line, "data:") {
			continue
		}
		var rawEv map[string]any
		if err := json.Unmarshal([]byte(strings.TrimSpace(strings.TrimPrefix(line, "data:"))), &rawEv); err != nil {
			continue
		}
		idx++
		typ, _ := rawEv["type"].(string)
		if typ == "agent_status" {
			id, _ := rawEv["id"].(string)
			st, _ := rawEv["status"].(string)
			if st == "berjalan" {
				seenStart[id] = idx
			} else {
				seenDone[id] = idx
			}
		}
		if typ == "done" {
			for _, id := range []string{"p1", "p2"} {
				if seenDone[id] == 0 {
					doneArrivedWhileToolsPending = true
				}
			}
		}
	}
	if len(seenStart) != 2 || len(seenDone) != 2 {
		t.Fatalf("dua sub-agent harus mulai dan selesai, start=%v done=%v", seenStart, seenDone)
	}
	// Paralel: kedua event 'berjalan' harus muncul sebelum ada yang 'selesai'.
	firstDone := seenDone["p1"]
	if seenDone["p2"] < firstDone {
		firstDone = seenDone["p2"]
	}
	lastStart := seenStart["p1"]
	if seenStart["p2"] > lastStart {
		lastStart = seenStart["p2"]
	}
	if lastStart > firstDone {
		t.Fatalf("tool tidak berjalan paralel: start=%v done=%v", seenStart, seenDone)
	}
	if doneArrivedWhileToolsPending {
		t.Fatalf("event done tidak boleh datang sebelum tool selesai: start=%v done=%v", seenStart, seenDone)
	}
}

func TestSubAgentLLMBerjalanParalelDanEventStreaming(t *testing.T) {
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Messages []struct {
				Role    string `json:"role"`
				Content string `json:"content"`
			} `json:"messages"`
			Tools []map[string]any `json:"tools"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		// Panggilan sub-agent LLM: tidak membawa tools, beri jeda agar tumpang tindih terukur.
		if len(req.Tools) == 0 {
			time.Sleep(200 * time.Millisecond)
			_ = json.NewEncoder(w).Encode(map[string]any{
				"choices": []map[string]any{{"message": map[string]any{"content": "hasil sub-agent"}}},
			})
			return
		}
		hasTool := false
		for _, m := range req.Messages {
			if m.Role == "tool" {
				hasTool = true
			}
		}
		var msg map[string]any
		if !hasTool {
			msg = map[string]any{
				"role":    "assistant",
				"content": "",
				"tool_calls": []map[string]any{
					{"id": "s1", "type": "function", "function": map[string]any{"name": "kumpulkan_data", "arguments": `{"tujuan":"kumpulkan data utang","data_dibutuhkan":"utang"}`}},
					{"id": "s2", "type": "function", "function": map[string]any{"name": "susun_aksi", "arguments": `{"tujuan":"susun pengingat","data_pendukung":"utang"}`}},
				},
			}
		} else {
			msg = map[string]any{"role": "assistant", "content": "Selesai."}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"choices": []map[string]any{{"message": msg}}})
	}))
	defer upstream.Close()

	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	var mu sync.Mutex
	berjalan := map[string]time.Time{}
	selesai := map[string]time.Time{}
	mulai := time.Now()
	emit := func(ev map[string]any) {
		if ev["type"] != "agent_status" {
			return
		}
		id, _ := ev["id"].(string)
		mu.Lock()
		defer mu.Unlock()
		if ev["status"] == "berjalan" {
			berjalan[id] = time.Now()
		} else {
			selesai[id] = time.Now()
		}
	}
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"messages": []map[string]string{{"role": "user", "content": "buat pengingat utang"}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	httpReq := httptest.NewRequest(http.MethodPost, "/api/v1/chat", bytes.NewReader(raw))
	_ = req
	_ = httpReq

	var reqBody chatRequest
	_ = json.Unmarshal(raw, &reqBody)
	_ = h.runAgent(context.Background(), "", reqBody, emit)
	semua := time.Since(mulai)

	mu.Lock()
	defer mu.Unlock()
	if len(berjalan) != 2 || len(selesai) != 2 {
		t.Fatalf("dua sub-agent harus berjalan & selesai: berjalan=%v selesai=%v", berjalan, selesai)
	}
	// Streaming: event berjalan terkirim sebelum sub-agent selesai (bukan ditahan).
	for id := range berjalan {
		if !berjalan[id].Before(selesai[id]) {
			t.Fatalf("event berjalan harus dikirim sebelum selesai untuk %s", id)
		}
	}
	// Paralel: dua panggilan LLM masing-masing 200ms selesai < 350ms total.
	if semua > 380*time.Millisecond {
		t.Fatalf("dua sub-agent tampak berurutan, total %v", semua)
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
