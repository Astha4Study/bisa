package datatools

import (
	"encoding/csv"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

// Toolbox menjalankan tool data lokal (CSV) yang dibatasi ke folder store.
type Toolbox struct {
	BaseDir string
	Root    string
	Roots   []string
	cache   sync.Map
}

func NewToolboxFolder(folder string) *Toolbox {
	return &Toolbox{Root: folder}
}

func NewToolboxFolders(folders []string) *Toolbox {
	return &Toolbox{Roots: folders}
}

func NewToolbox(baseDir string) *Toolbox {
	if strings.TrimSpace(baseDir) == "" {
		baseDir = "./data"
	}
	return &Toolbox{BaseDir: baseDir}
}

type Table struct {
	Headers []string
	Rows    [][]string
}

func (t *Toolbox) pathFor(storeID, file string) (string, error) {
	if len(t.Roots) > 0 {
		cleanFile := filepath.Clean(file)
		if filepath.IsAbs(cleanFile) || strings.Contains(cleanFile, "..") || strings.ContainsAny(cleanFile, `\/`) {
			return "", fmt.Errorf("nama file tidak valid")
		}
		for _, root := range t.Roots {
			p := filepath.Join(root, cleanFile)
			if _, err := os.Stat(p); err == nil {
				return p, nil
			}
		}
		return "", fmt.Errorf("file tidak ditemukan: %s", file)
	}
	if strings.TrimSpace(t.Root) != "" {
		cleanFile := filepath.Clean(file)
		if filepath.IsAbs(cleanFile) || strings.Contains(cleanFile, "..") || strings.ContainsAny(cleanFile, `\/`) {
			return "", fmt.Errorf("nama file tidak valid")
		}
		return filepath.Join(t.Root, cleanFile), nil
	}
	if strings.TrimSpace(storeID) == "" {
		storeID = "default"
	}
	cleanStore := filepath.Clean(storeID)
	if strings.Contains(cleanStore, "..") || filepath.IsAbs(cleanStore) {
		return "", fmt.Errorf("store_id tidak valid")
	}
	cleanFile := filepath.Clean(file)
	if filepath.IsAbs(cleanFile) || strings.Contains(cleanFile, "..") || strings.ContainsAny(cleanFile, `\/`) {
		return "", fmt.Errorf("nama file tidak valid")
	}
	return filepath.Join(t.BaseDir, cleanStore, cleanFile), nil
}

func (t *Toolbox) readCSV(storeID, file string) (*Table, error) {
	p, err := t.pathFor(storeID, file)
	if err != nil {
		return nil, err
	}
	lowerFile := strings.ToLower(file)
	if strings.HasSuffix(lowerFile, ".xlsx") || strings.HasSuffix(lowerFile, ".xlsm") || strings.HasSuffix(lowerFile, ".ods") {
		header, err := t.DetectHeader(storeID, file, "")
		if err != nil {
			return nil, err
		}
		sheets, _, err := t.readWorkbook(storeID, file)
		if err != nil {
			return nil, err
		}
		target, err := pilihSheet(sheets, "")
		if err != nil {
			return nil, err
		}
		hr := int(header["header_row"].(int)) - 1
		headers := header["headers"].([]string)
		var rows [][]string
		if hr+1 <= len(target.Rows) {
			rows = target.Rows[hr+1:]
		}
		return &Table{Headers: headers, Rows: rows}, nil
	}
	info, err := os.Stat(p)
	if err != nil {
		return nil, fmt.Errorf("file tidak ditemukan: %s", file)
	}
	cacheKey := fmt.Sprintf("%s:%d", p, info.ModTime().UnixNano())
	if v, ok := t.cache.Load(cacheKey); ok {
		return v.(*Table), nil
	}
	f, err := os.Open(p)
	if err != nil {
		return nil, fmt.Errorf("file tidak ditemukan: %s", file)
	}
	defer f.Close()
	r := csv.NewReader(f)
	r.FieldsPerRecord = -1
	records, err := r.ReadAll()
	if err != nil {
		return nil, fmt.Errorf("gagal membaca CSV: %w", err)
	}
	if len(records) == 0 {
		return &Table{}, nil
	}
	tbl := &Table{Headers: records[0], Rows: records[1:]}
	t.cache.Store(cacheKey, tbl)
	return tbl, nil
}

// Execute menjalankan salah satu tool berdasarkan nama dan argumen.
func (t *Toolbox) Execute(storeID, name string, args map[string]any) (any, error) {
	switch name {
	case "read_header":
		if isNewFormat(str(args, "file")) {
			h, err := t.DetectHeader(storeID, str(args, "file"), str(args, "sheet"))
			if err != nil {
				return nil, err
			}
			return map[string]any{"file": str(args, "file"), "columns": h["headers"], "header_row": h["header_row"]}, nil
		}
		return t.ReadHeader(storeID, str(args, "file"))
	case "preview_rows":
		limit := intAt(args, "limit", 4)
		if str(args, "sheet") != "" || isNewFormat(str(args, "file")) {
			return t.PreviewSheet(storeID, str(args, "file"), str(args, "sheet"), limit)
		}
		return t.PreviewRows(storeID, str(args, "file"), limit)
	case "profile_data":
		return t.ProfileData(storeID, str(args, "file"))
	case "filter_rows":
		return t.FilterRows(storeID, str(args, "file"), str(args, "column"), str(args, "value"), intAt(args, "limit", 50))
	case "aggregate_data":
		return t.AggregateDataOrdered(storeID, str(args, "file"), str(args, "group_by"), str(args, "column"), str(args, "op"), str(args, "order"), intAt(args, "limit", 0))
	case "join_tables":
		return t.JoinTables(storeID, str(args, "file_a"), str(args, "file_b"), str(args, "key_a"), str(args, "key_b"))
	case "check_low_stock":
		return t.CheckLowStock(storeID, str(args, "file"), str(args, "stock_column"), str(args, "min_column"))
	case "list_receivables":
		return t.ListReceivables(storeID, str(args, "file"), str(args, "due_column"), str(args, "amount_column"), str(args, "paid_column"), time.Now())
	case "list_files":
		return t.ListFiles(storeID)
	case "list_sheets":
		return t.ListSheets(storeID, str(args, "file"))
	case "read_rows":
		if str(args, "sheet") != "" || isNewFormat(str(args, "file")) {
			return t.ReadSheetRows(storeID, str(args, "file"), str(args, "sheet"), intAt(args, "offset", intAt(args, "start", 0)), intAt(args, "limit", 20))
		}
		return t.ReadRows(storeID, str(args, "file"), intAt(args, "start", 0), intAt(args, "limit", 20))
	case "inspect_file":
		return t.InspectFile(storeID, str(args, "file"))
	case "detect_header":
		return t.DetectHeader(storeID, str(args, "file"), str(args, "sheet"))
	case "search_data":
		return t.SearchData(storeID, str(args, "file"), str(args, "query"))
	case "read_formulas":
		return t.ReadFormulas(storeID, str(args, "file"), str(args, "sheet"))
	case "map_columns":
		mapping, _ := args["mapping"].(map[string]string)
		return t.MapColumns(storeID, str(args, "file"), mapping)
	case "validate_data":
		return t.ValidateData(storeID, str(args, "file"), strSlice(args, "date_columns"), strSlice(args, "numeric_columns"))
	case "find_duplicates":
		return t.FindDuplicates(storeID, str(args, "file"), strSlice(args, "key_columns"))
	case "normalize_data":
		return t.NormalizeData(storeID, str(args, "file"), str(args, "output"), strSlice(args, "date_columns"), strSlice(args, "numeric_columns"))
	case "sort_top_n":
		return t.SortTopN(storeID, str(args, "file"), str(args, "column"), intAt(args, "n", 10), str(args, "order") != "asc")
	case "compare_periods":
		return t.ComparePeriods(storeID, str(args, "file"), str(args, "date_column"), str(args, "value_column"), str(args, "start_a"), str(args, "end_a"), str(args, "start_b"), str(args, "end_b"))
	case "calculate_profit":
		return t.CalculateProfit(storeID, str(args, "file"), str(args, "sell_column"), str(args, "buy_column"), str(args, "qty_column"), str(args, "discount_column"))
	case "detect_anomalies":
		return t.DetectAnomalies(storeID, str(args, "file"), str(args, "qty_column"), str(args, "discount_column"), str(args, "total_column"))
	case "create_chart":
		labels, _ := args["labels"].([]string)
		values, _ := args["values"].([]float64)
		return t.CreateChart(str(args, "chart_type"), labels, values), nil
	case "export_report":
		rows, _ := args["rows"].([]map[string]string)
		return t.ExportReport(storeID, str(args, "output"), str(args, "format"), rows)
	case "draft_message":
		return t.DraftMessage(str(args, "message_type"), str(args, "recipient"), str(args, "context")), nil
	case "whatsapp_drafts":
		return t.WhatsAppDrafts(
			storeID,
			str(args, "file"),
			str(args, "sheet"),
			str(args, "nomor_column"),
			str(args, "nama_column"),
			str(args, "pesan_column"),
			str(args, "template"),
			str(args, "filter_column"),
			str(args, "filter_value"),
			str(args, "sort_column"),
			str(args, "sort_order"),
			intAt(args, "limit", 10),
		)
	case "propose_update":
		changes, _ := args["changes"].(map[string]string)
		return t.ProposeUpdate(storeID, str(args, "file"), str(args, "key_column"), str(args, "key_value"), changes)
	case "execute_action":
		approved, _ := args["approved"].(bool)
		return ExecuteAction(approved)
	default:
		return nil, fmt.Errorf("tool tidak dikenal: %s", name)
	}
}

func (t *Toolbox) ReadHeader(storeID, file string) (map[string]any, error) {
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	return map[string]any{"file": file, "columns": tbl.Headers, "rows": len(tbl.Rows)}, nil
}

func (t *Toolbox) PreviewRows(storeID, file string, limit int) (map[string]any, error) {
	if limit <= 0 {
		limit = 4
	}
	if limit > 50 {
		limit = 50
	}
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	n := min(len(tbl.Rows), limit)
	rows := make([]map[string]string, 0, n)
	for i := 0; i < n; i++ {
		row := map[string]string{}
		for c, h := range tbl.Headers {
			if c < len(tbl.Rows[i]) {
				row[h] = tbl.Rows[i][c]
			}
		}
		rows = append(rows, row)
	}
	return map[string]any{"file": file, "columns": tbl.Headers, "preview": rows, "total_rows": len(tbl.Rows)}, nil
}

type ColumnProfile struct {
	Name   string `json:"name"`
	Type   string `json:"type"`
	Empty  int    `json:"empty"`
	Unique int    `json:"unique"`
	Min    any    `json:"min,omitempty"`
	Max    any    `json:"max,omitempty"`
}

func (t *Toolbox) ProfileData(storeID, file string) (map[string]any, error) {
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	profiles := make([]ColumnProfile, 0, len(tbl.Headers))
	for c, header := range tbl.Headers {
		p := ColumnProfile{Name: header}
		unique := map[string]struct{}{}
		var nums []float64
		empty := 0
		for _, row := range tbl.Rows {
			val := ""
			if c < len(row) {
				val = strings.TrimSpace(row[c])
			}
			if val == "" {
				empty++
				continue
			}
			unique[val] = struct{}{}
			if n, err := parseNumber(val); err == nil {
				nums = append(nums, n)
			}
		}
		p.Empty = empty
		p.Unique = len(unique)
		if len(nums) == len(tbl.Rows)-empty && len(nums) > 0 {
			p.Type = "number"
			sort.Float64s(nums)
			p.Min = nums[0]
			p.Max = nums[len(nums)-1]
		} else {
			p.Type = "text"
		}
		profiles = append(profiles, p)
	}
	return map[string]any{"file": file, "rows": len(tbl.Rows), "profiles": profiles}, nil
}

func (t *Toolbox) FilterRows(storeID, file, column, value string, limit int) (map[string]any, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	idx := indexOf(tbl.Headers, column)
	if idx < 0 {
		return nil, fmt.Errorf("kolom tidak ditemukan: %s", column)
	}
	out := []map[string]string{}
	for _, row := range tbl.Rows {
		if idx < len(row) && strings.EqualFold(strings.TrimSpace(row[idx]), strings.TrimSpace(value)) {
			m := map[string]string{}
			for c, h := range tbl.Headers {
				if c < len(row) {
					m[h] = row[c]
				}
			}
			out = append(out, m)
			if len(out) >= limit {
				break
			}
		}
	}
	return map[string]any{"file": file, "matched": len(out), "rows": out}, nil
}

func (t *Toolbox) AggregateData(storeID, file, groupBy, column, op string) (map[string]any, error) {
	return t.AggregateDataOrdered(storeID, file, groupBy, column, op, "", 0)
}

func (t *Toolbox) AggregateDataOrdered(storeID, file, groupBy, column, op, order string, limit int) (map[string]any, error) {
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	op = strings.ToLower(strings.TrimSpace(op))
	if op == "" {
		op = "sum"
	}
	gIdx := indexOf(tbl.Headers, groupBy)
	cIdx := indexOf(tbl.Headers, column)
	if gIdx < 0 && groupBy != "" {
		return nil, fmt.Errorf("kolom group_by tidak ditemukan: %s", groupBy)
	}
	if cIdx < 0 {
		return nil, fmt.Errorf("kolom tidak ditemukan: %s", column)
	}
	type bucket struct {
		sum   float64
		sumSq float64
		n     int
		min   float64
		max   float64
		cnt   int
		vals  []float64
		uniq  map[string]struct{}
	}
	groups := map[string]*bucket{}
	for _, row := range tbl.Rows {
		key := "all"
		if gIdx >= 0 && gIdx < len(row) {
			key = row[gIdx]
		}
		b := groups[key]
		if b == nil {
			b = &bucket{min: math.MaxFloat64, max: -math.MaxFloat64, uniq: map[string]struct{}{}}
			groups[key] = b
		}
		b.cnt++
		if cIdx >= 0 && cIdx < len(row) {
			raw := strings.TrimSpace(row[cIdx])
			b.uniq[raw] = struct{}{}
			if n, err := parseNumber(raw); err == nil {
				b.sum += n
				b.sumSq += n * n
				b.n++
				b.vals = append(b.vals, n)
				if n < b.min {
					b.min = n
				}
				if n > b.max {
					b.max = n
				}
			}
		}
	}
	result := map[string]any{}
	totalSum := 0.0
	for _, b := range groups {
		totalSum += b.sum
	}
	keys := make([]string, 0, len(groups))
	for k := range groups {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	type entry struct {
		key string
		val float64
	}
	entries := make([]entry, 0, len(keys))
	for _, k := range keys {
		b := groups[k]
		val := 0.0
		switch op {
		case "count":
			val = float64(b.cnt)
		case "count_distinct", "distinct":
			val = float64(len(b.uniq))
		case "avg", "mean":
			if b.n > 0 {
				val = b.sum / float64(b.n)
			}
		case "min":
			if b.n > 0 {
				val = b.min
			}
		case "max":
			if b.n > 0 {
				val = b.max
			}
		case "median":
			if len(b.vals) > 0 {
				vs := append([]float64{}, b.vals...)
				sort.Float64s(vs)
				m := len(vs) / 2
				if len(vs)%2 == 1 {
					val = vs[m]
				} else {
					val = (vs[m-1] + vs[m]) / 2
				}
			}
		case "stddev":
			if b.n > 1 {
				mean := b.sum / float64(b.n)
				variance := (b.sumSq - float64(b.n)*mean*mean) / float64(b.n)
				if variance > 0 {
					val = math.Sqrt(variance)
				}
			}
		case "share", "percent":
			if totalSum != 0 {
				val = b.sum / totalSum * 100
			}
		default:
			val = b.sum
		}
		entries = append(entries, entry{key: k, val: val})
	}
	if strings.EqualFold(order, "desc") {
		sort.SliceStable(entries, func(i, j int) bool { return entries[i].val > entries[j].val })
	} else if strings.EqualFold(order, "asc") {
		sort.SliceStable(entries, func(i, j int) bool { return entries[i].val < entries[j].val })
	}
	if limit > 0 && len(entries) > limit {
		entries = entries[:limit]
	}
	lengkap := map[string]any{}
	for _, e := range entries {
		result[e.key] = e.val
		lengkap[e.key] = e.val
	}
	return map[string]any{"file": file, "group_by": groupBy, "column": column, "op": op, "result": result}, nil
}

func (t *Toolbox) JoinTables(storeID, fileA, fileB, keyA, keyB string) (map[string]any, error) {
	a, err := t.readCSV(storeID, fileA)
	if err != nil {
		return nil, err
	}
	b, err := t.readCSV(storeID, fileB)
	if err != nil {
		return nil, err
	}
	ka := indexOf(a.Headers, keyA)
	kb := indexOf(b.Headers, keyB)
	if ka < 0 {
		return nil, fmt.Errorf("kolom kunci tidak ditemukan di %s: %s", fileA, keyA)
	}
	if kb < 0 {
		return nil, fmt.Errorf("kolom kunci tidak ditemukan di %s: %s", fileB, keyB)
	}
	lookup := map[string]map[string]string{}
	for _, row := range b.Rows {
		if kb >= len(row) {
			continue
		}
		m := map[string]string{}
		for c, h := range b.Headers {
			if c < len(row) && h != keyB {
				m[h] = row[c]
			}
		}
		lookup[row[kb]] = m
	}
	out := []map[string]string{}
	limit := 100
	for _, row := range a.Rows {
		if len(out) >= limit || ka >= len(row) {
			break
		}
		m := map[string]string{}
		for c, h := range a.Headers {
			if c < len(row) {
				m[h] = row[c]
			}
		}
		if other, ok := lookup[row[ka]]; ok {
			for k, v := range other {
				m[k] = v
			}
		}
		out = append(out, m)
	}
	return map[string]any{"joined_rows": out, "total": len(out)}, nil
}

func (t *Toolbox) CheckLowStock(storeID, file, stockCol, minCol string) (map[string]any, error) {
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	sIdx := indexOf(tbl.Headers, stockCol)
	mIdx := indexOf(tbl.Headers, minCol)
	if sIdx < 0 || mIdx < 0 {
		return nil, fmt.Errorf("kolom stok/minimum tidak ditemukan")
	}
	low := []map[string]string{}
	for _, row := range tbl.Rows {
		if sIdx >= len(row) || mIdx >= len(row) {
			continue
		}
		stok, e1 := parseNumber(row[sIdx])
		minimum, e2 := parseNumber(row[mIdx])
		if e1 != nil || e2 != nil {
			continue
		}
		if stok < minimum {
			m := map[string]string{}
			for c, h := range tbl.Headers {
				if c < len(row) {
					m[h] = row[c]
				}
			}
			low = append(low, m)
		}
	}
	return map[string]any{"file": file, "low_stock": low, "total": len(low)}, nil
}

func (t *Toolbox) ListReceivables(storeID, file, dueCol, amountCol, paidCol string, now time.Time) (map[string]any, error) {
	tbl, err := t.readCSV(storeID, file)
	if err != nil {
		return nil, err
	}
	dIdx := indexOf(tbl.Headers, dueCol)
	aIdx := indexOf(tbl.Headers, amountCol)
	pIdx := indexOf(tbl.Headers, paidCol)
	if dIdx < 0 || aIdx < 0 {
		return nil, fmt.Errorf("kolom jatuh tempo/jumlah tidak ditemukan")
	}
	out := []map[string]any{}
	for _, row := range tbl.Rows {
		if dIdx >= len(row) || aIdx >= len(row) {
			continue
		}
		if pIdx >= 0 && pIdx < len(row) && strings.EqualFold(strings.TrimSpace(row[pIdx]), "lunas") {
			continue
		}
		amount, err := parseNumber(row[aIdx])
		if err != nil {
			continue
		}
		due, err := parseDate(row[dIdx])
		if err != nil {
			continue
		}
		days := int(now.Sub(due).Hours() / 24)
		if days < 0 {
			days = 0
		}
		out = append(out, map[string]any{
			"row":          row,
			"amount":       amount,
			"due_date":     due.Format("2006-01-02"),
			"overdue_days": days,
		})
	}
	return map[string]any{"file": file, "receivables": out, "total": len(out)}, nil
}

func parseNumber(s string) (float64, error) {
	s = strings.TrimSpace(s)
	s = strings.ReplaceAll(s, "Rp", "")
	s = strings.ReplaceAll(s, "rp", "")
	s = strings.ReplaceAll(s, " ", "")
	s = strings.ReplaceAll(s, ".", "")
	s = strings.ReplaceAll(s, ",", ".")
	return strconv.ParseFloat(s, 64)
}

func parseDate(s string) (time.Time, error) {
	s = strings.TrimSpace(s)
	for _, layout := range []string{"2006-01-02", "02/01/2006", "2/1/2006", "02-01-2006"} {
		if t, err := time.Parse(layout, s); err == nil {
			return t, nil
		}
	}
	return time.Time{}, fmt.Errorf("tanggal tidak valid")
}

func indexOf(list []string, target string) int {
	for i, v := range list {
		if strings.EqualFold(v, target) {
			return i
		}
	}
	return -1
}

func str(args map[string]any, key string) string {
	if v, ok := args[key].(string); ok {
		return v
	}
	return ""
}

func isNewFormat(file string) bool {
	lower := strings.ToLower(file)
	return strings.HasSuffix(lower, ".tsv") || strings.HasSuffix(lower, ".txt") || strings.HasSuffix(lower, ".xlsx") || strings.HasSuffix(lower, ".xlsm") || strings.HasSuffix(lower, ".xls") || strings.HasSuffix(lower, ".ods")
}

func strSlice(args map[string]any, key string) []string {
	switch v := args[key].(type) {
	case []string:
		return v
	case []any:
		out := make([]string, 0, len(v))
		for _, x := range v {
			if s, ok := x.(string); ok {
				out = append(out, s)
			}
		}
		return out
	}
	return nil
}

func intAt(args map[string]any, key string, def int) int {
	switch v := args[key].(type) {
	case int:
		return v
	case float64:
		return int(v)
	case string:
		if n, err := strconv.Atoi(v); err == nil {
			return n
		}
	}
	return def
}
