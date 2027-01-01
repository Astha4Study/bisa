package service

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"bisa/internal/model"
	"bisa/internal/repository"
)

func TestGatewayProviderCRUDAndValidation(t *testing.T) {
	repo := repository.NewInMemoryGatewayRepository()
	svc := NewGatewayService(repo)
	ctx := context.Background()

	created, err := svc.SaveProvider(ctx, ProviderInput{
		Name: "OpenAI", BaseURL: "https://api.openai.com/v1", APIKey: "sk-test",
		Models: []string{"gpt-4o-mini", "gpt-4o"}, Status: "Aktif",
	})
	if err != nil {
		t.Fatalf("save: %v", err)
	}
	if created.ID == "" || len(created.Models) != 2 {
		t.Fatalf("unexpected provider: %+v", created)
	}

	if _, err := svc.SaveProvider(ctx, ProviderInput{Name: "X", BaseURL: "not-a-url", APIKey: "k", Models: []string{"m"}, Status: "Aktif"}); !errors.Is(err, ErrGatewayInvalid) {
		t.Fatalf("want ErrGatewayInvalid, got %v", err)
	}
	if _, err := svc.SaveProvider(ctx, ProviderInput{Name: "X", BaseURL: "https://x.test/v1", APIKey: "k", Models: []string{"m"}, Status: "Aneh"}); !errors.Is(err, ErrGatewayInvalid) {
		t.Fatalf("invalid status: want ErrGatewayInvalid, got %v", err)
	}

	updated, err := svc.SaveProvider(ctx, ProviderInput{ID: created.ID, Name: "OpenAI 2", BaseURL: created.BaseURL, APIKey: "sk-new", Models: []string{"gpt-4o"}, Status: "Fallback"})
	if err != nil || updated.Name != "OpenAI 2" || updated.Status != "Fallback" {
		t.Fatalf("update: %+v err=%v", updated, err)
	}
	if err := svc.DeleteProvider(ctx, created.ID); err != nil {
		t.Fatalf("delete: %v", err)
	}
	list, _ := svc.ListProviders(ctx)
	if len(list) != 0 {
		t.Fatalf("want empty, got %d", len(list))
	}
}

func TestGatewayProviderConnectionTest(t *testing.T) {
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/models" || r.Header.Get("Authorization") != "Bearer sk-ok" {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		_, _ = w.Write([]byte(`{"data":[{"id":"gpt-4o-mini"}]}`))
	}))
	defer upstream.Close()

	repo := repository.NewInMemoryGatewayRepository()
	svc := NewGatewayService(repo)
	ctx := context.Background()

	ok, err := svc.SaveProvider(ctx, ProviderInput{Name: "Ok", BaseURL: upstream.URL, APIKey: "sk-ok", Models: []string{"gpt-4o-mini"}, Status: "Aktif"})
	if err != nil {
		t.Fatalf("save ok: %v", err)
	}
	tested, err := svc.TestProvider(ctx, ok.ID)
	if err != nil {
		t.Fatalf("test ok: %v", err)
	}
	if tested.PingMS <= 0 {
		t.Fatalf("want ping > 0, got %d", tested.PingMS)
	}

	bad, _ := svc.SaveProvider(ctx, ProviderInput{Name: "Bad", BaseURL: upstream.URL, APIKey: "sk-bad", Models: []string{"m"}, Status: "Aktif"})
	if _, err := svc.TestProvider(ctx, bad.ID); !errors.Is(err, ErrProviderUnreachable) {
		t.Fatalf("want ErrProviderUnreachable, got %v", err)
	}
}

func TestGatewayPricingTelemetryAndLogs(t *testing.T) {
	repo := repository.NewInMemoryGatewayRepository()
	svc := NewGatewayService(repo)
	ctx := context.Background()

	if _, err := svc.SavePricing(ctx, []PricingInput{
		{Model: "gpt-4o-mini", Provider: "OpenAI • Agen Kasir", PriceIn: 2400, PriceOut: 9600, Margin: 25},
	}); err != nil {
		t.Fatalf("save pricing: %v", err)
	}
	pricing, _ := svc.ListPricing(ctx)
	if len(pricing) != 1 || pricing[0].PriceIn != 2400 {
		t.Fatalf("unexpected pricing: %+v", pricing)
	}

	svc.RecordCall(ctx, model.AIGatewayLog{StoreName: "Bakso Berkah", Model: "gpt-4o-mini", Endpoint: "api.openai.com/v1", UsageIn: 1_000_000, UsageOut: 0, LatencyMS: 300, StatusCode: 200})
	svc.RecordCall(ctx, model.AIGatewayLog{StoreName: "Kopi", Model: "gemini-2.5-flash", Endpoint: "google", UsageIn: 0, UsageOut: 0, LatencyMS: 900, StatusCode: 429, Detail: "rate limit"})
	svc.RecordCall(ctx, model.AIGatewayLog{StoreName: "Warung", Model: "gpt-4o-mini", Endpoint: "api.openai.com/v1", UsageIn: 0, UsageOut: 0, LatencyMS: 500, StatusCode: 502, Detail: "timeout"})

	telem, err := svc.Telemetry(ctx)
	if err != nil {
		t.Fatalf("telemetry: %v", err)
	}
	if telem.TotalRequests != 3 || telem.Count429 != 1 || telem.Count502 != 1 {
		t.Fatalf("counts wrong: %+v", telem)
	}
	if telem.TotalTokensIn != 1_000_000 {
		t.Fatalf("tokens wrong: %+v", telem)
	}
	if telem.ErrorRate < 66 || telem.ErrorRate > 67 {
		t.Fatalf("error rate wrong: %v", telem.ErrorRate)
	}
	// 1M token input * Rp2400/1M * 1.25 = Rp3000
	if telem.Revenue != 3000 {
		t.Fatalf("revenue wrong: %d", telem.Revenue)
	}
	if telem.AvgLatencyMS != (300+900+500)/3 {
		t.Fatalf("avg latency wrong: %d", telem.AvgLatencyMS)
	}

	rows, _ := svc.ListLogs(ctx, "429")
	if len(rows) != 1 || rows[0].StatusCode != 429 {
		t.Fatalf("filter logs wrong: %+v", rows)
	}
	rows, _ = svc.ListLogs(ctx, "all")
	if len(rows) != 3 {
		t.Fatalf("want 3 logs, got %d", len(rows))
	}
}

func TestGatewayZombieLogsExcludedFromTelemetry(t *testing.T) {
	repo := repository.NewInMemoryGatewayRepository()
	svc := NewGatewayService(repo)
	ctx := context.Background()
	old := model.AIGatewayLog{Model: "m", Endpoint: "e", StatusCode: 200, LatencyMS: 99999, CreatedAt: time.Now().Add(-48 * time.Hour)}
	_ = repo.AddLog(ctx, old)
	_ = repo.AddLog(ctx, model.AIGatewayLog{Model: "m", Endpoint: "e", StatusCode: 200, LatencyMS: 100})
	telem, err := svc.Telemetry(ctx)
	if err != nil {
		t.Fatalf("telemetry: %v", err)
	}
	if telem.TotalRequests != 1 || telem.AvgLatencyMS != 100 {
		t.Fatalf("old logs leaked into telemetry: %+v", telem)
	}
}

func TestGatewayActiveProviderFallback(t *testing.T) {
	repo := repository.NewInMemoryGatewayRepository()
	svc := NewGatewayService(repo)
	ctx := context.Background()
	_, _ = svc.SaveProvider(ctx, ProviderInput{Name: "Fallback", BaseURL: "https://fallback.test/v1", APIKey: "k2", Models: []string{"m2"}, Status: "Fallback"})
	_, _ = svc.SaveProvider(ctx, ProviderInput{Name: "Primary", BaseURL: "https://primary.test/v1", APIKey: "k1", Models: []string{"m1"}, Status: "Aktif"})

	p, err := svc.ActiveProvider(ctx, "")
	if err != nil || p.Name != "Primary" {
		t.Fatalf("want primary, got %+v err=%v", p, err)
	}
	p, err = svc.ActiveProvider(ctx, "m2")
	if err != nil || p.Name != "Fallback" {
		t.Fatalf("want fallback for m2, got %+v err=%v", p, err)
	}
}
