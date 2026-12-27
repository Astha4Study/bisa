package datatools

import (
	"os"
	"path/filepath"
	"testing"
	"time"
)

func setupData(t *testing.T) *Toolbox {
	t.Helper()
	dir := t.TempDir()
	storeDir := filepath.Join(dir, "store-1")
	if err := os.MkdirAll(storeDir, 0o755); err != nil {
		t.Fatal(err)
	}
	write := func(name, content string) {
		if err := os.WriteFile(filepath.Join(storeDir, name), []byte(content), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	write("stok.csv", "produk,stok,minimum,harga\nBakso Urat,8,10,25000\nMi Ayam,12,5,18000\nEs Teh,3,5,5000\n")
	write("transaksi.csv", "tanggal,produk,qty,total,status\n2026-01-01,Bakso Urat,2,50000,lunas\n2026-01-02,Mi Ayam,1,18000,belum\n2026-01-02,Es Teh,3,15000,belum\n")
	write("produk.csv", "produk,kategori\nBakso Urat,Makanan\nMi Ayam,Makanan\nEs Teh,Minuman\n")
	write("piutang.csv", "pelanggan,jatuh_tempo,jumlah,status\nBudi,2026-01-01,50000,belum\nSari,2026-01-10,75000,belum\nAndi,2026-01-01,20000,lunas\n")
	return NewToolbox(dir)
}

func TestReadHeader(t *testing.T) {
	tb := setupData(t)
	res, err := tb.Execute("store-1", "read_header", map[string]any{"file": "stok.csv"})
	if err != nil {
		t.Fatal(err)
	}
	out := res.(map[string]any)
	if len(out["columns"].([]string)) != 4 || out["rows"].(int) != 3 {
		t.Fatalf("hasil tidak sesuai: %+v", out)
	}
}

func TestPreviewRows(t *testing.T) {
	tb := setupData(t)
	res, err := tb.Execute("store-1", "preview_rows", map[string]any{"file": "stok.csv"})
	if err != nil {
		t.Fatal(err)
	}
	preview := res.(map[string]any)["preview"].([]map[string]string)
	if len(preview) != 3 || preview[0]["produk"] != "Bakso Urat" {
		t.Fatalf("preview tidak sesuai: %+v", preview)
	}
}

func TestProfileData(t *testing.T) {
	tb := setupData(t)
	res, err := tb.Execute("store-1", "profile_data", map[string]any{"file": "stok.csv"})
	if err != nil {
		t.Fatal(err)
	}
	profiles := res.(map[string]any)["profiles"].([]ColumnProfile)
	if profiles[1].Name != "stok" || profiles[1].Type != "number" || profiles[1].Min != float64(3) || profiles[1].Max != float64(12) {
		t.Fatalf("profile stok tidak sesuai: %+v", profiles[1])
	}
}

func TestFilterRows(t *testing.T) {
	tb := setupData(t)
	res, err := tb.Execute("store-1", "filter_rows", map[string]any{"file": "transaksi.csv", "column": "status", "value": "belum"})
	if err != nil {
		t.Fatal(err)
	}
	out := res.(map[string]any)
	if out["matched"].(int) != 2 {
		t.Fatalf("mau 2 baris, dapat %+v", out["matched"])
	}
}

func TestAggregateData(t *testing.T) {
	tb := setupData(t)
	res, err := tb.Execute("store-1", "aggregate_data", map[string]any{"file": "transaksi.csv", "group_by": "produk", "column": "qty", "op": "sum"})
	if err != nil {
		t.Fatal(err)
	}
	result := res.(map[string]any)["result"].(map[string]any)
	if result["Es Teh"] != float64(3) || result["Bakso Urat"] != float64(2) {
		t.Fatalf("agregasi tidak sesuai: %+v", result)
	}
}

func TestJoinTables(t *testing.T) {
	tb := setupData(t)
	res, err := tb.Execute("store-1", "join_tables", map[string]any{"file_a": "stok.csv", "file_b": "produk.csv", "key_a": "produk", "key_b": "produk"})
	if err != nil {
		t.Fatal(err)
	}
	rows := res.(map[string]any)["joined_rows"].([]map[string]string)
	if len(rows) != 3 || rows[0]["kategori"] != "Makanan" {
		t.Fatalf("join tidak sesuai: %+v", rows)
	}
}

func TestCheckLowStock(t *testing.T) {
	tb := setupData(t)
	res, err := tb.Execute("store-1", "check_low_stock", map[string]any{"file": "stok.csv", "stock_column": "stok", "min_column": "minimum"})
	if err != nil {
		t.Fatal(err)
	}
	low := res.(map[string]any)["low_stock"].([]map[string]string)
	if len(low) != 2 || low[0]["produk"] != "Bakso Urat" {
		t.Fatalf("low stock tidak sesuai: %+v", low)
	}
}

func TestListReceivables(t *testing.T) {
	tb := setupData(t)
	now := time.Date(2026, 1, 5, 0, 0, 0, 0, time.UTC)
	res, err := tb.ListReceivables("store-1", "piutang.csv", "jatuh_tempo", "jumlah", "status", now)
	if err != nil {
		t.Fatal(err)
	}
	rec := res["receivables"].([]map[string]any)
	if len(rec) != 2 {
		t.Fatalf("mau 2 piutang belum lunas, dapat %d", len(rec))
	}
	if rec[0]["overdue_days"].(int) != 4 {
		t.Fatalf("hari terlambat tidak sesuai: %+v", rec[0])
	}
}

func TestPathTraversalBlocked(t *testing.T) {
	tb := setupData(t)
	if _, err := tb.Execute("store-1", "read_header", map[string]any{"file": "../secret.csv"}); err == nil {
		t.Fatal("path traversal harus ditolak")
	}
}

func TestAdvancedTools(t *testing.T) {
	tb := setupData(t)
	// list_files
	files, err := tb.ListFiles("store-1")
	if err != nil || len(files) < 4 {
		t.Fatalf("list_files gagal: %v %v", files, err)
	}
	// list_sheets
	if _, err := tb.ListSheets("store-1", "stok.csv"); err != nil {
		t.Fatal(err)
	}
	// read_rows
	res, err := tb.ReadRows("store-1", "stok.csv", 1, 1)
	if err != nil || len(res["rows"].([]map[string]string)) != 1 {
		t.Fatalf("read_rows gagal: %+v %v", res, err)
	}
	// map_columns
	res, err = tb.MapColumns("store-1", "stok.csv", nil)
	if err != nil || res["mapping"].(map[string]string)["stok"] != "stok" {
		t.Fatalf("map_columns gagal: %+v %v", res, err)
	}
	// validate_data
	res, err = tb.ValidateData("store-1", "stok.csv", nil, []string{"stok"})
	if err != nil || res["total_issues"].(int) != 0 {
		t.Fatalf("validate_data gagal: %+v %v", res, err)
	}
	// find_duplicates
	res, err = tb.FindDuplicates("store-1", "transaksi.csv", []string{"produk"})
	if err != nil || res["total"].(int) != 0 {
		t.Fatalf("find_duplicates gagal: %+v %v", res, err)
	}
	// normalize_data
	if _, err := tb.NormalizeData("store-1", "stok.csv", "norm.csv", nil, []string{"harga"}); err != nil {
		t.Fatal(err)
	}
	// sort_top_n
	res, err = tb.SortTopN("store-1", "stok.csv", "stok", 2, true)
	if err != nil || len(res["top"].([]map[string]string)) != 2 {
		t.Fatalf("sort_top_n gagal: %+v %v", res, err)
	}
	// compare_periods
	res, err = tb.ComparePeriods("store-1", "transaksi.csv", "tanggal", "total", "2026-01-01", "2026-01-01", "2026-01-02", "2026-01-02")
	if err != nil || res["period_a"].(float64) != 50000 {
		t.Fatalf("compare_periods gagal: %+v %v", res, err)
	}
	// calculate_profit
	res, err = tb.CalculateProfit("store-1", "stok.csv", "harga", "harga", "stok", "")
	if err != nil || res["gross_profit"].(float64) != 0 {
		t.Fatalf("calculate_profit gagal: %+v %v", res, err)
	}
	// detect_anomalies
	res, err = tb.DetectAnomalies("store-1", "stok.csv", "stok", "minimum", "harga")
	if err != nil || res["total"].(int) != 0 {
		t.Fatalf("detect_anomalies gagal: %+v %v", res, err)
	}
	// create_chart
	chart := tb.CreateChart("bar", []string{"a"}, []float64{1})
	if chart["type"] != "bar" {
		t.Fatal("create_chart gagal")
	}
	// export_report
	if _, err := tb.ExportReport("store-1", "out.csv", "csv", []map[string]string{{"a": "1"}}); err != nil {
		t.Fatal(err)
	}
	// draft_message
	draft := tb.DraftMessage("pengingat", "Budi", "Tagihan jatuh tempo")
	if draft["sent"].(bool) {
		t.Fatal("draft tidak boleh terkirim otomatis")
	}
	// propose_update
	res, err = tb.ProposeUpdate("store-1", "stok.csv", "produk", "Bakso Urat", map[string]string{"stok": "20"})
	if err != nil || res["after"].(map[string]string)["stok"] != "20" || res["executed"].(bool) {
		t.Fatalf("propose_update gagal: %+v %v", res, err)
	}
	// execute_action must require approval
	if _, err := ExecuteAction(false); err == nil {
		t.Fatal("execute_action tanpa persetujuan harus ditolak")
	}
	if _, err := ExecuteAction(true); err != nil {
		t.Fatal(err)
	}
}

func TestAggregateOrderLimitDanRumusLain(t *testing.T) {
	tb := setupData(t)
	res, err := tb.Execute("store-1", "aggregate_data", map[string]any{
		"file": "transaksi.csv", "group_by": "produk", "column": "qty", "op": "sum", "order": "desc", "limit": 1,
	})
	if err != nil {
		t.Fatal(err)
	}
	result := res.(map[string]any)["result"].(map[string]any)
	if len(result) != 1 || result["Es Teh"] != float64(3) {
		t.Fatalf("top 1 salah: %+v", result)
	}
	res, err = tb.Execute("store-1", "aggregate_data", map[string]any{
		"file": "transaksi.csv", "group_by": "produk", "column": "qty", "op": "median",
	})
	if err != nil {
		t.Fatal(err)
	}
	if res.(map[string]any)["op"] != "median" {
		t.Fatal("op median gagal")
	}
	res, err = tb.Execute("store-1", "aggregate_data", map[string]any{
		"file": "transaksi.csv", "group_by": "produk", "column": "qty", "op": "share",
	})
	if err != nil {
		t.Fatal(err)
	}
	if res.(map[string]any)["op"] != "share" {
		t.Fatal("op share gagal")
	}
}

func TestCacheBacaUlangFile(t *testing.T) {
	tb := setupData(t)
	_, _ = tb.readCSV("store-1", "stok.csv")
	res, err := tb.Execute("store-1", "read_header", map[string]any{"file": "stok.csv"})
	if err != nil || len(res.(map[string]any)["columns"].([]string)) != 4 {
		t.Fatalf("cache baca ulang gagal: %+v %v", res, err)
	}
}
