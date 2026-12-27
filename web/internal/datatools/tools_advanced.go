package datatools

import (
	"encoding/csv"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"
)

type FileInfo struct {
	Name    string `json:"name"`
	Size    int64  `json:"size"`
	ModTime string `json:"mod_time"`
}

func (t *Toolbox) ListFiles(storeID string) ([]FileInfo, error) {
	dirs := t.Roots
	if len(dirs) == 0 {
		dir := t.Root
		if strings.TrimSpace(dir) == "" {
			if strings.TrimSpace(storeID) == "" {
				storeID = "default"
			}
			dir = filepath.Join(t.BaseDir, filepath.Clean(storeID))
		}
		dirs = []string{dir}
	}
	out := []FileInfo{}
	for _, dir := range dirs {
		entries, err := os.ReadDir(dir)
		if err != nil {
			continue
		}
		for _, e := range entries {
			if e.IsDir() {
				continue
			}
			ext := strings.ToLower(filepath.Ext(e.Name()))
			if ext != ".csv" && ext != ".xlsx" && ext != ".xlsm" && ext != ".ods" && ext != ".tsv" && ext != ".txt" {
				continue
			}
			info, err := e.Info()
			if err != nil {
				continue
			}
			out = append(out, FileInfo{Name: e.Name(), Size: info.Size(), ModTime: info.ModTime().Format(time.RFC3339)})
		}
	}
	if len(out) == 0 {
		return nil, fmt.Errorf("folder store tidak ditemukan atau kosong")
	}
	return out, nil
}

func (t *Toolbox) ListSheets(storeID, file string) (map[string]any, error) {
	if strings.HasSuffix(strings.ToLower(file), ".xlsx") {
		return nil, fmt.Errorf("format XLSX belum didukung pada tool ini, gunakan CSV")
	}
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	return map[string]any{
		"file": "Sheet1",
		"sheets": []map[string]any{
			{"name": "Sheet1", "rows": len(tbl.Rows), "columns": len(tbl.Headers)},
		},
	}, nil
}

func (t *Toolbox) ReadRows(storeID, file string, start, limit int) (map[string]any, error) {
	if start < 0 {
		start = 0
	}
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	if start >= len(tbl.Rows) {
		return map[string]any{"rows": []map[string]string{}, "start": start, "total": len(tbl.Rows)}, nil
	}
	end := min(len(tbl.Rows), start+limit)
	out := []map[string]string{}
	for _, row := range tbl.Rows[start:end] {
		m := map[string]string{}
		for c, h := range tbl.Headers {
			if c < len(row) {
				m[h] = row[c]
			}
		}
		out = append(out, m)
	}
	return map[string]any{"rows": out, "start": start, "total": len(tbl.Rows)}, nil
}

func (t *Toolbox) MapColumns(storeID, file string, mapping map[string]string) (map[string]any, error) {
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	standard := map[string]string{"jml": "qty", "jumlah": "qty", "qty": "qty", "harga": "price", "price": "price", "tanggal": "date", "date": "date", "produk": "product", "product": "product", "total": "total", "pelanggan": "customer"}
	result := map[string]string{}
	for _, h := range tbl.Headers {
		lower := strings.ToLower(strings.TrimSpace(h))
		if target, ok := mapping[h]; ok {
			result[h] = target
		} else if target, ok := standard[lower]; ok {
			result[h] = target
		} else {
			result[h] = lower
		}
	}
	return map[string]any{"file": file, "mapping": result}, nil
}

func (t *Toolbox) ValidateData(storeID, file string, dateCols, numericCols []string) (map[string]any, error) {
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	dateIdx := indexSet(tbl.Headers, dateCols)
	numIdx := indexSet(tbl.Headers, numericCols)
	issues := []map[string]any{}
	for r, row := range tbl.Rows {
		for c, h := range tbl.Headers {
			val := ""
			if c < len(row) {
				val = strings.TrimSpace(row[c])
			}
			if val == "" {
				issues = append(issues, map[string]any{"row": r + 2, "column": h, "issue": "kolom kosong"})
				continue
			}
			if dateIdx[c] {
				if _, err := parseDate(val); err != nil {
					issues = append(issues, map[string]any{"row": r + 2, "column": h, "issue": "tanggal salah", "value": val})
				}
			}
			if numIdx[c] {
				if n, err := parseNumber(val); err != nil {
					issues = append(issues, map[string]any{"row": r + 2, "column": h, "issue": "angka tidak valid", "value": val})
				} else if n < 0 {
					issues = append(issues, map[string]any{"row": r + 2, "column": h, "issue": "angka negatif", "value": val})
				}
			}
		}
	}
	return map[string]any{"file": file, "issues": issues, "total_issues": len(issues)}, nil
}

func (t *Toolbox) FindDuplicates(storeID, file string, keyColumns []string) (map[string]any, error) {
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	idxs := []int{}
	if len(keyColumns) == 0 {
		for i := range tbl.Headers {
			idxs = append(idxs, i)
		}
	} else {
		for _, col := range keyColumns {
			idx := indexOf(tbl.Headers, col)
			if idx < 0 {
				return nil, fmt.Errorf("kolom tidak ditemukan: %s", col)
			}
			idxs = append(idxs, idx)
		}
	}
	seen := map[string]int{}
	dups := []map[string]any{}
	for r, row := range tbl.Rows {
		parts := []string{}
		for _, idx := range idxs {
			if idx < len(row) {
				parts = append(parts, strings.TrimSpace(row[idx]))
			}
		}
		key := strings.Join(parts, "|")
		seen[key]++
		if seen[key] == 2 {
			dups = append(dups, map[string]any{"key": key, "first_row": seen[key], "row": r + 2})
		} else if seen[key] > 2 {
			dups = append(dups, map[string]any{"key": key, "row": r + 2})
		}
	}
	return map[string]any{"file": file, "duplicates": dups, "total": len(dups)}, nil
}

func (t *Toolbox) NormalizeData(storeID, file, output string, dateCols, numericCols []string) (map[string]any, error) {
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	if output == "" {
		output = "normalized_" + file
	}
	dateIdx := indexSet(tbl.Headers, dateCols)
	numIdx := indexSet(tbl.Headers, numericCols)
	rows := make([][]string, len(tbl.Rows))
	for r, row := range tbl.Rows {
		nr := make([]string, len(tbl.Headers))
		for c := range tbl.Headers {
			val := ""
			if c < len(row) {
				val = strings.TrimSpace(row[c])
			}
			if dateIdx[c] {
				if d, err := parseDate(val); err == nil {
					val = d.Format("2006-01-02")
				}
			}
			if numIdx[c] {
				if n, err := parseNumber(val); err == nil {
					val = fmt.Sprintf("%.2f", n)
				}
			}
			nr[c] = val
		}
		rows[r] = nr
	}
	p, err := t.pathFor(storeID, output)
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
		return nil, err
	}
	f, err := os.Create(p)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	w := csv.NewWriter(f)
	_ = w.Write(tbl.Headers)
	_ = w.WriteAll(rows)
	if err := w.Error(); err != nil {
		return nil, err
	}
	return map[string]any{"output": output, "rows": len(rows)}, nil
}

func (t *Toolbox) SortTopN(storeID, file, column string, n int, desc bool) (map[string]any, error) {
	if n <= 0 {
		n = 10
	}
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	idx := indexOf(tbl.Headers, column)
	if idx < 0 {
		return nil, fmt.Errorf("kolom tidak ditemukan: %s", column)
	}
	rows := append([][]string{}, tbl.Rows...)
	sort.SliceStable(rows, func(i, j int) bool {
		ai, _ := parseNumber(rows[i][idx])
		aj, _ := parseNumber(rows[j][idx])
		if desc {
			return ai > aj
		}
		return ai < aj
	})
	if len(rows) > n {
		rows = rows[:n]
	}
	out := []map[string]string{}
	for _, row := range rows {
		m := map[string]string{}
		for c, h := range tbl.Headers {
			if c < len(row) {
				m[h] = row[c]
			}
		}
		out = append(out, m)
	}
	return map[string]any{"file": file, "top": out, "column": column}, nil
}

func (t *Toolbox) ComparePeriods(storeID, file, dateCol, valueCol, startA, endA, startB, endB string) (map[string]any, error) {
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	dIdx := indexOf(tbl.Headers, dateCol)
	vIdx := indexOf(tbl.Headers, valueCol)
	if dIdx < 0 || vIdx < 0 {
		return nil, fmt.Errorf("kolom tanggal/nilai tidak ditemukan")
	}
	da, _ := time.Parse("2006-01-02", startA)
	db, _ := time.Parse("2006-01-02", endA)
	dc, _ := time.Parse("2006-01-02", startB)
	dd, _ := time.Parse("2006-01-02", endB)
	var sumA, sumB float64
	for _, row := range tbl.Rows {
		if dIdx >= len(row) || vIdx >= len(row) {
			continue
		}
		dt, err := parseDate(row[dIdx])
		if err != nil {
			continue
		}
		val, err := parseNumber(row[vIdx])
		if err != nil {
			continue
		}
		if !dt.Before(da) && !dt.After(db) {
			sumA += val
		}
		if !dt.Before(dc) && !dt.After(dd) {
			sumB += val
		}
	}
	change := 0.0
	if sumA != 0 {
		change = (sumB - sumA) / sumA * 100
	}
	return map[string]any{"period_a": sumA, "period_b": sumB, "change_percent": math.Round(change*100) / 100}, nil
}

func (t *Toolbox) CalculateProfit(storeID, file, sellCol, buyCol, qtyCol, discCol string) (map[string]any, error) {
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	sIdx := indexOf(tbl.Headers, sellCol)
	bIdx := indexOf(tbl.Headers, buyCol)
	qIdx := indexOf(tbl.Headers, qtyCol)
	dIdx := -1
	if discCol != "" {
		dIdx = indexOf(tbl.Headers, discCol)
	}
	if sIdx < 0 || bIdx < 0 || qIdx < 0 {
		return nil, fmt.Errorf("kolom harga jual/beli/qty tidak ditemukan")
	}
	total := 0.0
	for _, row := range tbl.Rows {
		if sIdx >= len(row) || bIdx >= len(row) || qIdx >= len(row) {
			continue
		}
		sell, e1 := parseNumber(row[sIdx])
		buy, e2 := parseNumber(row[bIdx])
		qty, e3 := parseNumber(row[qIdx])
		if e1 != nil || e2 != nil || e3 != nil {
			continue
		}
		disc := 0.0
		if dIdx >= 0 && dIdx < len(row) {
			disc, _ = parseNumber(row[dIdx])
		}
		total += (sell-buy)*qty - disc
	}
	return map[string]any{"gross_profit": total}, nil
}

func (t *Toolbox) DetectAnomalies(storeID, file, qtyCol, discCol, totalCol string) (map[string]any, error) {
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	qIdx := indexOf(tbl.Headers, qtyCol)
	dIdx := indexOf(tbl.Headers, discCol)
	tIdx := indexOf(tbl.Headers, totalCol)
	anomalies := []map[string]any{}
	for r, row := range tbl.Rows {
		reasons := []string{}
		if qIdx >= 0 && qIdx < len(row) {
			if q, err := parseNumber(row[qIdx]); err == nil && q <= 0 {
				reasons = append(reasons, "qty tidak wajar")
			}
		}
		if dIdx >= 0 && dIdx < len(row) {
			if d, err := parseNumber(row[dIdx]); err == nil && d > 50 {
				reasons = append(reasons, "diskon tidak wajar")
			}
		}
		if tIdx >= 0 && tIdx < len(row) {
			if tot, err := parseNumber(row[tIdx]); err == nil && tot < 0 {
				reasons = append(reasons, "total negatif")
			}
		}
		if len(reasons) > 0 {
			anomalies = append(anomalies, map[string]any{"row": r + 2, "reasons": reasons})
		}
	}
	return map[string]any{"file": file, "anomalies": anomalies, "total": len(anomalies)}, nil
}

func (t *Toolbox) CreateChart(chartType string, labels []string, values []float64) map[string]any {
	if chartType == "" {
		chartType = "bar"
	}
	return map[string]any{
		"type":   chartType,
		"labels": labels,
		"datasets": []map[string]any{
			{"label": "nilai", "data": values},
		},
	}
}

func (t *Toolbox) ExportReport(storeID, output, format string, rows []map[string]string) (map[string]any, error) {
	format = strings.ToLower(strings.TrimSpace(format))
	if format == "" {
		format = "csv"
	}
	if format != "csv" {
		return nil, fmt.Errorf("format %s belum didukung, gunakan csv", format)
	}
	if output == "" {
		output = "laporan.csv"
	}
	p, err := t.pathFor(storeID, output)
	if err != nil {
		return nil, err
	}
	f, err := os.Create(p)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	w := csv.NewWriter(f)
	headers := []string{}
	if len(rows) > 0 {
		for k := range rows[0] {
			headers = append(headers, k)
		}
		sort.Strings(headers)
	}
	_ = w.Write(headers)
	for _, r := range rows {
		line := make([]string, len(headers))
		for i, h := range headers {
			line[i] = r[h]
		}
		_ = w.Write(line)
	}
	w.Flush()
	return map[string]any{"output": output, "format": format, "rows": len(rows)}, w.Error()
}

func (t *Toolbox) DraftMessage(messageType, recipient, context string) map[string]any {
	body := fmt.Sprintf("Halo %s,\n\n%s\n\nTerima kasih.", recipient, strings.TrimSpace(context))
	return map[string]any{
		"type":      messageType,
		"recipient": recipient,
		"draft":     body,
		"sent":      false,
		"requires_approval": true,
	}
}

func (t *Toolbox) ProposeUpdate(storeID, file, keyCol, keyValue string, changes map[string]string) (map[string]any, error) {
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	kIdx := indexOf(tbl.Headers, keyCol)
	if kIdx < 0 {
		return nil, fmt.Errorf("kolom kunci tidak ditemukan: %s", keyCol)
	}
	for r, row := range tbl.Rows {
		if kIdx < len(row) && strings.EqualFold(strings.TrimSpace(row[kIdx]), strings.TrimSpace(keyValue)) {
			before := map[string]string{}
			after := map[string]string{}
			for c, h := range tbl.Headers {
				if c < len(row) {
					before[h] = row[c]
					after[h] = row[c]
				}
			}
			for k, v := range changes {
				after[k] = v
			}
			return map[string]any{"file": file, "row": r + 2, "before": before, "after": after, "requires_approval": true, "executed": false}, nil
		}
	}
	return nil, fmt.Errorf("baris dengan %s=%s tidak ditemukan", keyCol, keyValue)
}

// ExecuteAction hanya mengizinkan eksekusi jika sudah disetujui Owner.
func ExecuteAction(approved bool) (map[string]any, error) {
	if !approved {
		return nil, fmt.Errorf("aksi berisiko membutuhkan persetujuan Owner")
	}
	return map[string]any{"executed": true}, nil
}

func indexSet(headers, cols []string) map[int]bool {
	set := map[int]bool{}
	for _, c := range cols {
		if idx := indexOf(headers, c); idx >= 0 {
			set[idx] = true
		}
	}
	return set
}
