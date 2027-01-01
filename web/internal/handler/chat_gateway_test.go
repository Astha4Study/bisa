package handler

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/repository"
	"bisa/internal/service"
)

func TestChatUsesGatewayProviderAndRecordsLog(t *testing.T) {
	var gotAuth, gotModel string
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotAuth = r.Header.Get("Authorization")
		var body struct {
			Model string `json:"model"`
		}
		_ = json.NewDecoder(r.Body).Decode(&body)
		gotModel = body.Model
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"choices":[{"message":{"content":"Halo dari provider"}}],"usage":{"prompt_tokens":12,"completion_tokens":8}}`))
	}))
	defer upstream.Close()

	repo := repository.NewInMemoryGatewayRepository()
	svc := service.NewGatewayService(repo)
	_, err := svc.SaveProvider(context.Background(), service.ProviderInput{
		Name: "Test Provider", BaseURL: upstream.URL, APIKey: "secret-key",
		Models: []string{"model-a"}, Status: "Aktif",
	})
	if err != nil {
		t.Fatalf("save provider: %v", err)
	}
	h := NewChatHandler("", "", "", nil)
	h.SetGateway(svc)
	app := fiber.New()
	app.Post("/chat", h.Chat)
	app.Get("/models", h.Models)

	req := httptest.NewRequest(http.MethodPost, "/chat", strings.NewReader(`{"messages":[{"role":"user","content":"halo"}],"store_id":"store-1","store_name":"Toko A"}`))
	req.Header.Set("Content-Type", "application/json")
	resp, err := app.Test(req, 5000)
	if err != nil {
		t.Fatalf("chat request: %v", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("chat status: want 200, got %d", resp.StatusCode)
	}
	if gotAuth != "Bearer secret-key" || gotModel != "model-a" {
		t.Fatalf("upstream got auth=%q model=%q", gotAuth, gotModel)
	}

	var payload struct {
		Data struct {
			Reply string `json:"reply"`
		} `json:"data"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&payload); err != nil {
		t.Fatalf("decode chat: %v", err)
	}
	if payload.Data.Reply != "Halo dari provider" {
		t.Fatalf("reply: got %q", payload.Data.Reply)
	}

	logs, err := svc.ListLogs(context.Background(), "all")
	if err != nil || len(logs) != 1 {
		t.Fatalf("logs: want 1, got %d (err=%v)", len(logs), err)
	}
	if logs[0].StoreName != "Toko A" || logs[0].UsageIn != 12 || logs[0].UsageOut != 8 || logs[0].StatusCode != 200 {
		t.Fatalf("unexpected log: %+v", logs[0])
	}
	tel, err := svc.Telemetry(context.Background())
	if err != nil {
		t.Fatalf("telemetry: %v", err)
	}
	if tel.TotalRequests != 1 || tel.TotalTokensIn != 12 || tel.TotalTokensOut != 8 {
		t.Fatalf("unexpected telemetry: %+v", tel)
	}

	req = httptest.NewRequest(http.MethodGet, "/models", nil)
	resp2, err := app.Test(req, 5000)
	if err != nil {
		t.Fatalf("models request: %v", err)
	}
	defer resp2.Body.Close()
	var modelsResp struct {
		Data struct {
			Models []string `json:"models"`
		} `json:"data"`
	}
	_ = json.NewDecoder(resp2.Body).Decode(&modelsResp)
	if len(modelsResp.Data.Models) != 1 || modelsResp.Data.Models[0] != "model-a" {
		t.Fatalf("models: got %+v", modelsResp.Data.Models)
	}
}
