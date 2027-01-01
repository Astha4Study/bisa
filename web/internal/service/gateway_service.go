package service

import (
	"context"
	"errors"
	"fmt"
	"math"
	"net/http"
	"net/url"
	"sort"
	"strings"
	"time"

	"bisa/internal/model"
	"bisa/internal/repository"
)

var (
	ErrGatewayInvalid      = errors.New("gateway input is invalid")
	ErrProviderUnreachable = errors.New("provider endpoint is unreachable")
	ErrNoActiveProvider    = errors.New("no active AI provider configured")
)

type ProviderInput struct {
	ID      string   `json:"id"`
	Name    string   `json:"name"`
	BaseURL string   `json:"base_url"`
	APIKey  string   `json:"api_key"`
	Models  []string `json:"models"`
	Status  string   `json:"status"`
}

type PricingInput struct {
	Model    string `json:"model"`
	Provider string `json:"provider"`
	PriceIn  int64  `json:"price_in"`
	PriceOut int64  `json:"price_out"`
	Margin   int64  `json:"margin"`
}

type GatewayService struct {
	repo   repository.GatewayRepository
	client *http.Client
	now    func() time.Time
}

func NewGatewayService(repo repository.GatewayRepository) *GatewayService {
	return &GatewayService{repo: repo, client: &http.Client{Timeout: 5 * time.Second}, now: time.Now}
}

func (s *GatewayService) ListProviders(ctx context.Context) ([]model.AIProvider, error) {
	return s.repo.ListProviders(ctx)
}

func validStatus(status string) bool {
	return status == "Aktif" || status == "Fallback" || status == "Nonaktif"
}

func bersihkanModels(models []string) []string {
	out := make([]string, 0, len(models))
	seen := map[string]bool{}
	for _, raw := range models {
		m := strings.TrimSpace(raw)
		if m == "" || seen[m] {
			continue
		}
		seen[m] = true
		out = append(out, m)
	}
	return out
}

func (s *GatewayService) SaveProvider(ctx context.Context, input ProviderInput) (model.AIProvider, error) {
	p := model.AIProvider{
		ID:      strings.TrimSpace(input.ID),
		Name:    strings.TrimSpace(input.Name),
		BaseURL: strings.TrimRight(strings.TrimSpace(input.BaseURL), "/"),
		APIKey:  strings.TrimSpace(input.APIKey),
		Models:  bersihkanModels(input.Models),
		Status:  strings.TrimSpace(input.Status),
	}
	if p.Status == "" {
		p.Status = "Aktif"
	}
	if p.ID != "" && p.APIKey == "" {
		if existing, found, err := s.repo.FindProvider(ctx, p.ID); err != nil {
			return model.AIProvider{}, err
		} else if found {
			p.APIKey = existing.APIKey
		}
	}
	if p.Name == "" || p.APIKey == "" || len(p.Models) == 0 || !validStatus(p.Status) {
		return model.AIProvider{}, ErrGatewayInvalid
	}
	parsed, err := url.ParseRequestURI(p.BaseURL)
	if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") || parsed.Host == "" {
		return model.AIProvider{}, ErrGatewayInvalid
	}
	saved, err := s.repo.SaveProvider(ctx, p)
	if errors.Is(err, repository.ErrGatewayNotFound) {
		return model.AIProvider{}, repository.ErrGatewayNotFound
	}
	return saved, err
}

func (s *GatewayService) DeleteProvider(ctx context.Context, id string) error {
	return s.repo.DeleteProvider(ctx, id)
}

func (s *GatewayService) TestProvider(ctx context.Context, id string) (model.AIProvider, error) {
	p, found, err := s.repo.FindProvider(ctx, id)
	if err != nil {
		return model.AIProvider{}, err
	}
	if !found {
		return model.AIProvider{}, repository.ErrGatewayNotFound
	}
	mulai := time.Now()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, p.BaseURL+"/models", nil)
	if err != nil {
		return model.AIProvider{}, ErrProviderUnreachable
	}
	req.Header.Set("Authorization", "Bearer "+p.APIKey)
	resp, err := s.client.Do(req)
	if err != nil {
		return model.AIProvider{}, ErrProviderUnreachable
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return model.AIProvider{}, ErrProviderUnreachable
	}
	p.PingMS = time.Since(mulai).Milliseconds()
	if p.PingMS < 1 {
		p.PingMS = 1
	}
	saved, err := s.repo.SaveProvider(ctx, p)
	if err != nil {
		return model.AIProvider{}, err
	}
	return saved, nil
}

func (s *GatewayService) ListPricing(ctx context.Context) ([]model.AIPricing, error) {
	rows, err := s.repo.ListPricing(ctx)
	if err != nil {
		return nil, err
	}
	providers, err := s.repo.ListProviders(ctx)
	if err != nil {
		return nil, err
	}
	seen := map[string]bool{}
	for _, row := range rows {
		seen[row.Model] = true
	}
	for _, p := range providers {
		for _, m := range p.Models {
			if m == "" || seen[m] {
				continue
			}
			seen[m] = true
			rows = append(rows, model.AIPricing{Model: m, Provider: p.Name})
		}
	}
	return rows, nil
}

func (s *GatewayService) SavePricing(ctx context.Context, rows []PricingInput) ([]model.AIPricing, error) {
	if len(rows) == 0 {
		return nil, ErrGatewayInvalid
	}
	out := make([]model.AIPricing, 0, len(rows))
	for _, row := range rows {
		modelName := strings.TrimSpace(row.Model)
		if modelName == "" || row.PriceIn < 0 || row.PriceOut < 0 || row.Margin < 0 || row.Margin > 200 {
			return nil, ErrGatewayInvalid
		}
		out = append(out, model.AIPricing{
			Model:    modelName,
			Provider: strings.TrimSpace(row.Provider),
			PriceIn:  row.PriceIn,
			PriceOut: row.PriceOut,
			Margin:   row.Margin,
		})
	}
	return s.repo.SavePricing(ctx, out)
}

func (s *GatewayService) ListLogs(ctx context.Context, status string) ([]model.AIGatewayLog, error) {
	logs, err := s.repo.ListLogs(ctx, s.now().Add(-30*24*time.Hour), 200)
	if err != nil {
		return nil, err
	}
	status = strings.TrimSpace(status)
	if status == "" || status == "all" {
		return logs, nil
	}
	out := make([]model.AIGatewayLog, 0, len(logs))
	for _, l := range logs {
		if status == "error" {
			if l.StatusCode >= 400 {
				out = append(out, l)
			}
			continue
		}
		if fmt.Sprintf("%d", l.StatusCode) == status {
			out = append(out, l)
		}
	}
	return out, nil
}

func (s *GatewayService) RecordCall(ctx context.Context, entry model.AIGatewayLog) {
	if entry.StoreName == "" {
		entry.StoreName = entry.StoreID
	}
	_ = s.repo.AddLog(ctx, entry)
}

func percentile(sorted []int64, p float64) int64 {
	if len(sorted) == 0 {
		return 0
	}
	idx := int(math.Ceil(p/100*float64(len(sorted)))) - 1
	if idx < 0 {
		idx = 0
	}
	if idx >= len(sorted) {
		idx = len(sorted) - 1
	}
	return sorted[idx]
}

func (s *GatewayService) Telemetry(ctx context.Context) (model.AITelemetry, error) {
	logs, err := s.repo.ListLogs(ctx, s.now().Add(-24*time.Hour), 500)
	if err != nil {
		return model.AITelemetry{}, err
	}
	pricing, err := s.repo.ListPricing(ctx)
	if err != nil {
		return model.AITelemetry{}, err
	}
	providers, err := s.repo.ListProviders(ctx)
	if err != nil {
		return model.AITelemetry{}, err
	}
	hargaModel := map[string]model.AIPricing{}
	for _, p := range pricing {
		hargaModel[p.Model] = p
	}

	var out model.AITelemetry
	lat := make([]int64, 0, len(logs))
	var cost float64
	for _, l := range logs {
		out.TotalRequests++
		out.TotalTokensIn += l.UsageIn
		out.TotalTokensOut += l.UsageOut
		lat = append(lat, l.LatencyMS)
		if l.StatusCode >= 400 {
			continue
		}
		if l.StatusCode == 429 {
			out.Count429++
		}
		if l.StatusCode == 502 {
			out.Count502++
		}
	}
	for _, l := range logs {
		if l.StatusCode == 429 {
			out.Count429++
		} else if l.StatusCode == 502 {
			out.Count502++
		}
	}
	for _, l := range logs {
		if l.StatusCode >= 400 {
			continue
		}
		if p, ok := hargaModel[l.Model]; ok {
			cost += (float64(l.UsageIn)*float64(p.PriceIn) + float64(l.UsageOut)*float64(p.PriceOut)) / 1_000_000
		}
	}
	if out.TotalRequests > 0 {
		errorsCount := 0
		for _, l := range logs {
			if l.StatusCode >= 400 {
				errorsCount++
			}
		}
		out.ErrorRate = float64(errorsCount) / float64(out.TotalRequests) * 100
		var sum int64
		for _, v := range lat {
			sum += v
		}
		out.AvgLatencyMS = sum / int64(len(lat))
		sort.Slice(lat, func(i, j int) bool { return lat[i] < lat[j] })
		out.P95LatencyMS = percentile(lat, 95)
		out.P99LatencyMS = percentile(lat, 99)
	}
	// Revenue dihitung dengan margin rata-rata model yang punya log.
	totalMargin := 0.0
	jumlahMargin := 0
	for _, l := range logs {
		if p, ok := hargaModel[l.Model]; ok && l.StatusCode < 400 {
			totalMargin += float64(p.Margin)
			jumlahMargin++
		}
	}
	marginAvg := 0.0
	if jumlahMargin > 0 {
		marginAvg = totalMargin / float64(jumlahMargin)
	}
	out.Revenue = int64(math.Round(cost * (1 + marginAvg/100)))
	if out.Revenue > 0 {
		out.MarginPercent = (1 - cost/float64(out.Revenue)) * 100
	}
	for _, p := range providers {
		if p.Status == "Aktif" {
			out.ActiveProviders++
		}
		out.TotalModels += len(p.Models)
	}
	return out, nil
}

// ActiveProvider picks the provider for a model: primary matching the model,
// then any primary, then a fallback provider.
func (s *GatewayService) ActiveProvider(ctx context.Context, modelName string) (model.AIProvider, error) {
	providers, err := s.repo.ListProviders(ctx)
	if err != nil {
		return model.AIProvider{}, err
	}
	modelName = strings.TrimSpace(modelName)
	var primary, fallback *model.AIProvider
	for i := range providers {
		p := providers[i]
		if p.Status == "Nonaktif" || strings.TrimSpace(p.APIKey) == "" {
			continue
		}
		if p.Status == "Aktif" {
			if modelName == "" || containsModel(p.Models, modelName) {
				if primary == nil || (containsModel(p.Models, modelName) && !containsModel(primary.Models, modelName)) {
					cp := p
					primary = &cp
				}
			}
		}
		if p.Status == "Fallback" && fallback == nil {
			if modelName == "" || containsModel(p.Models, modelName) {
				cp := p
				fallback = &cp
			}
		}
	}
	if primary != nil {
		return *primary, nil
	}
	if fallback != nil {
		return *fallback, nil
	}
	return model.AIProvider{}, ErrNoActiveProvider
}

func containsModel(models []string, target string) bool {
	for _, m := range models {
		if m == target {
			return true
		}
	}
	return false
}

func (s *GatewayService) AvailableModels(ctx context.Context) ([]string, string) {
	providers, err := s.repo.ListProviders(ctx)
	if err != nil {
		return nil, ""
	}
	out := make([]string, 0)
	seen := map[string]bool{}
	for _, p := range providers {
		if p.Status == "Nonaktif" || strings.TrimSpace(p.APIKey) == "" {
			continue
		}
		for _, m := range p.Models {
			if !seen[m] {
				seen[m] = true
				out = append(out, m)
			}
		}
	}
	def := ""
	if len(out) > 0 {
		def = out[0]
	}
	return out, def
}
