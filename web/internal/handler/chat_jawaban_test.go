package handler

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestRapikanJawabanModelMembuangBocoranDanAksaraAsing(t *testing.T) {
	kotor := "Oh, Ольга, sekali lagi data usaha Anda belum terpasang. Halo, Ольга! Hrvatska, silakan buka menu Folder & Database dalamγράφ. (Saya, Ministral 3 14B, berbicara dalam bahasa Indonesia dan siap membantu, ya.)"
	bersih := rapikanJawabanModel(kotor)
	for _, terlarang := range []string{"Ольга", "Ministral", "berbicara dalam bahasa", "γράφ", "Hrvatska"} {
		if strings.Contains(bersih, terlarang) {
			t.Fatalf("jawaban masih mengandung %q: %q", terlarang, bersih)
		}
	}
	if !strings.Contains(bersih, "data usaha Anda belum terpasang") {
		t.Fatalf("isi jawaban Indonesia hilang: %q", bersih)
	}
	if strings.Contains(bersih, ", !") {
		t.Fatalf("tanda baca sisa pembersihan masih berantakan: %q", bersih)
	}
}

func TestFileDisebutMencocokkanNamaFileSumber(t *testing.T) {
	ada, hilang := fileDisebut(
		"Tolong ringkas /database_penjualan.xls dan /tidak_ada.csv",
		[]string{"database_penjualan.xls", "stok.csv"},
	)
	if len(ada) != 1 || ada[0] != "database_penjualan.xls" {
		t.Fatalf("file ada salah: %v", ada)
	}
	if len(hilang) != 1 || hilang[0] != "tidak_ada.csv" {
		t.Fatalf("file hilang salah: %v", hilang)
	}
	ada2, hilang2 := fileDisebut("Lihat /database penjualan.xls", []string{"database penjualan.xls"})
	if len(ada2) != 1 || len(hilang2) != 0 {
		t.Fatalf("nama file berspasi harus cocok: ada=%v hilang=%v", ada2, hilang2)
	}
}

func TestRunAgentMenyebutFilePilihanDanMembersihkanBalasan(t *testing.T) {
	var systemPrompt string
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Messages []struct {
				Role    string `json:"role"`
				Content string `json:"content"`
			} `json:"messages"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		for _, m := range req.Messages {
			if m.Role == "system" {
				systemPrompt = m.Content
			}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"choices": []map[string]any{{
				"message": map[string]any{
					"role":    "assistant",
					"content": "Data siap dibaca. Ольга (Saya, Ministral 3 14B, berbicara dalam bahasa Indonesia dan siap membantu, ya.)",
				},
			}},
		})
	}))
	defer upstream.Close()

	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"messages": []map[string]string{{"role": "user", "content": "Ringkas /database_penjualan.xls"}},
		"files": []map[string]string{{
			"name":           "database_penjualan.xls",
			"content_base64": "bmFtYSxzdG9rCkJha3NvLDgK",
		}},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/chat", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	resp, err := newChatApp(h).Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	var body chatResp
	_ = json.NewDecoder(resp.Body).Decode(&body)
	if !strings.Contains(systemPrompt, "File sumber yang dipilih pengguna lewat tanda /: database_penjualan.xls") {
		t.Fatalf("prompt tidak memuat file pilihan: %q", systemPrompt)
	}
	if strings.Contains(body.Data.Reply, "Ministral") || strings.Contains(body.Data.Reply, "Ольга") {
		t.Fatalf("balasan masih bocor: %q", body.Data.Reply)
	}
	if !strings.Contains(body.Data.Reply, "Data siap dibaca") {
		t.Fatalf("balasan bersih hilang: %q", body.Data.Reply)
	}
}
