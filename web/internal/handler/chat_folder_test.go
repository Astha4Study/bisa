package handler

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"reflect"
	"strings"
	"testing"

	"bisa/internal/model"
	"bisa/internal/repository"
)

func TestFolderSumberMemakaiFolderRequestBilaAda(t *testing.T) {
	ctx := context.Background()
	desktop := repository.NewInMemoryDesktopSyncRepository()
	if _, err := desktop.SaveSources(ctx, "store-1", []model.DesktopSource{
		{Folder: `C:\data\`, FileName: "a.csv", FilePath: `C:\data\a.csv`, Enabled: true},
		{Folder: `C:\nonaktif\`, FileName: "b.csv", FilePath: `C:\nonaktif\b.csv`, Enabled: false},
	}); err != nil {
		t.Fatal(err)
	}

	h := NewChatHandler("", "", "", nil)
	h.SetDesktopSources(desktop)

	if got := h.folderSumber(ctx, "store-1", []string{`D:\lain`}); !reflect.DeepEqual(got, []string{`D:\lain`}) {
		t.Fatalf("folder request harus dipakai apa adanya, dapat %v", got)
	}
	want := []string{`C:\data\`}
	if got := h.folderSumber(ctx, "store-1", nil); !reflect.DeepEqual(got, want) {
		t.Fatalf("folder desktop aktif: want %v, dapat %v", want, got)
	}
	if got := h.folderSumber(ctx, "store-lain", nil); len(got) != 0 {
		t.Fatalf("store lain harus kosong, dapat %v", got)
	}
}

func TestLocalToolMembacaFileKirimanDesktop(t *testing.T) {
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
			msg = toolCallMessage("f1", "list_files", `{}`)
		} else {
			msg = map[string]any{"role": "assistant", "content": "File terkirim: " + toolResult}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"choices": []map[string]any{{"message": msg}}})
	}))
	defer upstream.Close()

	h := NewChatHandler("test-key", upstream.URL, "kenari-free", []string{"kenari-free"})
	raw, _ := json.Marshal(map[string]any{
		"mode":     "agen",
		"messages": []map[string]string{{"role": "user", "content": "file apa saja?"}},
		"files": []map[string]string{{
			"name":           "stok_lokal.csv",
			"content_base64": base64.StdEncoding.EncodeToString([]byte("nama,stok\nBakso,8\n")),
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
	if !strings.Contains(body.Data.Reply, "stok_lokal.csv") {
		t.Fatalf("file kiriman desktop harus terbaca tool: %q", body.Data.Reply)
	}
}
