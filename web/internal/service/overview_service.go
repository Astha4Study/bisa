package service

import (
	"context"
	"errors"
	"math"
	"sort"
	"strings"
	"time"

	"bisa/internal/model"
	"bisa/internal/repository"
)

var ErrOverviewInvalidRange = errors.New("overview range must be 7d, 30d, or month")

const overviewActivityLimit = 10

var wib = time.FixedZone("WIB", 7*60*60)

type overviewRange struct {
	Key     string
	Days    int
	Monthly bool
}

func parseOverviewRange(raw string) (overviewRange, error) {
	switch strings.TrimSpace(raw) {
	case "", "7d":
		return overviewRange{Key: "7d", Days: 7}, nil
	case "30d":
		return overviewRange{Key: "30d", Days: 30}, nil
	case "month":
		return overviewRange{Key: "month", Monthly: true}, nil
	default:
		return overviewRange{}, ErrOverviewInvalidRange
	}
}

// OverviewService builds the tenant-scoped Overview & Usage payload from the
// same server-side sources used by both the web dashboard and the desktop GUI.
type OverviewService struct {
	gateway repository.GatewayRepository
	desktop repository.DesktopSyncRepository
	now     func() time.Time
}

func NewOverviewService(gateway repository.GatewayRepository, desktop repository.DesktopSyncRepository) *OverviewService {
	return &OverviewService{gateway: gateway, desktop: desktop, now: time.Now}
}

func roundIDR(value float64) float64 {
	return math.Round(value*10000) / 10000
}

func accumulate(logs []model.AIGatewayLog, pricing map[string]model.AIPricing) (model.OverviewTotals, int, int) {
	var total model.OverviewTotals
	errorsCount := 0
	unpricedCount := 0
	for _, entry := range logs {
		total.Requests++
		total.TokensIn += entry.UsageIn
		total.TokensOut += entry.UsageOut
		if entry.StatusCode >= 400 {
			errorsCount++
			continue
		}
		if price, ok := pricing[entry.Model]; ok {
			total.CostIDR += (float64(entry.UsageIn)*float64(price.PriceIn) +
				float64(entry.UsageOut)*float64(price.PriceOut)) / 1_000_000
		} else {
			// Token tanpa harga model tetap dihitung, tetapi biayanya tidak
			// boleh dianggap nol yang terkonfirmasi.
			unpricedCount++
		}
	}
	total.TokensTotal = total.TokensIn + total.TokensOut
	total.CostIDR = roundIDR(total.CostIDR)
	return total, errorsCount, unpricedCount
}

func (s *OverviewService) Build(ctx context.Context, storeID, rangeKey string) (model.Overview, error) {
	selected, err := parseOverviewRange(rangeKey)
	if err != nil {
		return model.Overview{}, err
	}

	now := s.now().In(wib)
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, wib)
	startLocal := today.AddDate(0, 0, -(selected.Days - 1))
	previousStartLocal := startLocal.AddDate(0, 0, -selected.Days)
	jumlahHari := selected.Days
	if selected.Monthly {
		// Tampilan bulanan memakai kalender tahun berjalan Jan-Des.
		startLocal = time.Date(now.Year(), time.January, 1, 0, 0, 0, 0, wib)
		previousStartLocal = time.Date(now.Year()-1, time.January, 1, 0, 0, 0, 0, wib)
		jumlahHari = today.YearDay()
	}
	startUTC := startLocal.UTC()
	previousStartUTC := previousStartLocal.UTC()
	untilUTC := now.UTC().Add(time.Nanosecond)

	logs, err := s.gateway.ListStoreLogs(ctx, storeID, startUTC, untilUTC)
	if err != nil {
		return model.Overview{}, err
	}
	previousLogs, err := s.gateway.ListStoreLogs(ctx, storeID, previousStartUTC, startUTC)
	if err != nil {
		return model.Overview{}, err
	}
	pricingRows, err := s.gateway.ListPricing(ctx)
	if err != nil {
		return model.Overview{}, err
	}
	pricing := make(map[string]model.AIPricing, len(pricingRows))
	for _, row := range pricingRows {
		pricing[row.Model] = row
	}

	currentTotals, errorsCount, unpricedCount := accumulate(logs, pricing)
	previousTotals, _, _ := accumulate(previousLogs, pricing)

	overview := model.Overview{
		Range:       selected.Key,
		Timezone:    "Asia/Jakarta",
		GeneratedAt: s.now().UTC(),
		Summary: model.OverviewSummary{
			Requests:          currentTotals.Requests,
			Errors:            errorsCount,
			UnpricedRequests:  unpricedCount,
			TokensIn:          currentTotals.TokensIn,
			TokensOut:         currentTotals.TokensOut,
			TokensTotal:       currentTotals.TokensTotal,
			CostIDR:           currentTotals.CostIDR,
			AvgRequestsPerDay: float64(currentTotals.Requests) / float64(jumlahHari),
			AvgCostPerDay:     roundIDR(currentTotals.CostIDR / float64(jumlahHari)),
			Previous:          previousTotals,
		},
		Daily:          make([]model.OverviewDaily, 0, selected.Days),
		Breakdown:      []model.OverviewBreakdown{},
		RecentActivity: []model.OverviewActivity{},
	}

	jumlahBucket := selected.Days
	if selected.Monthly {
		jumlahBucket = 12
		overview.Daily = make([]model.OverviewDaily, 0, jumlahBucket)
	}
	dailyIndex := make(map[string]int, jumlahBucket)
	if selected.Monthly {
		for bulan := time.January; bulan <= time.December; bulan++ {
			date := time.Date(now.Year(), bulan, 1, 0, 0, 0, 0, wib).Format("2006-01-02")
			dailyIndex[date[:7]] = len(overview.Daily)
			overview.Daily = append(overview.Daily, model.OverviewDaily{Date: date})
		}
	} else {
		for i := 0; i < selected.Days; i++ {
			date := startLocal.AddDate(0, 0, i).Format("2006-01-02")
			dailyIndex[date] = len(overview.Daily)
			overview.Daily = append(overview.Daily, model.OverviewDaily{Date: date})
		}
	}

	breakdown := make(map[string]*model.OverviewBreakdown)
	for _, entry := range logs {
		date := entry.CreatedAt.In(wib).Format("2006-01-02")
		if selected.Monthly {
			date = entry.CreatedAt.In(wib).Format("2006-01")
		}
		if idx, ok := dailyIndex[date]; ok {
			day := &overview.Daily[idx]
			day.Requests++
			day.TokensIn += entry.UsageIn
			day.TokensOut += entry.UsageOut
			day.TokensTotal += entry.UsageIn + entry.UsageOut
			if entry.StatusCode >= 400 {
				day.Errors++
			} else if price, priced := pricing[entry.Model]; priced {
				day.CostIDR += (float64(entry.UsageIn)*float64(price.PriceIn) +
					float64(entry.UsageOut)*float64(price.PriceOut)) / 1_000_000
			}
		}

		modelName := entry.Model
		if modelName == "" {
			modelName = "Tidak diketahui"
		}
		row := breakdown[modelName]
		if row == nil {
			row = &model.OverviewBreakdown{Model: modelName}
			breakdown[modelName] = row
		}
		row.Requests++
		row.TokensIn += entry.UsageIn
		row.TokensOut += entry.UsageOut
		row.TokensTotal += entry.UsageIn + entry.UsageOut
		if entry.StatusCode < 400 {
			if price, priced := pricing[entry.Model]; priced {
				row.CostIDR += (float64(entry.UsageIn)*float64(price.PriceIn) +
					float64(entry.UsageOut)*float64(price.PriceOut)) / 1_000_000
			} else {
				row.UnpricedRequests++
			}
		}
	}
	for i := range overview.Daily {
		overview.Daily[i].CostIDR = roundIDR(overview.Daily[i].CostIDR)
	}
	for _, row := range breakdown {
		row.CostIDR = roundIDR(row.CostIDR)
		overview.Breakdown = append(overview.Breakdown, *row)
	}
	sort.Slice(overview.Breakdown, func(i, j int) bool {
		if overview.Breakdown[i].TokensTotal == overview.Breakdown[j].TokensTotal {
			return overview.Breakdown[i].Model < overview.Breakdown[j].Model
		}
		return overview.Breakdown[i].TokensTotal > overview.Breakdown[j].TokensTotal
	})

	sources, err := s.desktop.ListSources(ctx, storeID)
	if err != nil {
		return model.Overview{}, err
	}
	syncLogs, err := s.desktop.ListLogs(ctx, storeID, overviewActivityLimit)
	if err != nil {
		return model.Overview{}, err
	}
	overview.Desktop.SourcesTotal = len(sources)
	for _, source := range sources {
		overview.Desktop.RowsTotal += source.Rows
		if source.Enabled {
			overview.Desktop.SourcesActive++
		}
		if overview.Desktop.LastSyncAt == nil || source.UpdatedAt.After(*overview.Desktop.LastSyncAt) {
			at := source.UpdatedAt
			overview.Desktop.LastSyncAt = &at
		}
	}
	if len(syncLogs) > 0 {
		latest := syncLogs[0].CreatedAt
		overview.Desktop.LastSyncAt = &latest
		for _, entry := range syncLogs {
			overview.RecentActivity = append(overview.RecentActivity, model.OverviewActivity{
				ID:        entry.ID,
				Type:      "sync",
				Title:     entry.Change,
				Detail:    strings.TrimSpace(entry.Source + " • " + entry.Detail),
				Status:    entry.Status,
				CreatedAt: entry.CreatedAt,
			})
		}
	}
	return overview, nil
}
