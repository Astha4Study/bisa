package datatools

import (
	"os"
	"testing"
)

func TestTmpFolderIntegration(t *testing.T) {
	folder := "C:/Users/ozan/Documents/tmp"
	if _, err := os.Stat(folder); err != nil {
		t.Skip("folder tmp tidak ada")
	}
	tb := NewToolboxFolder(folder)
	files, err := tb.ListFiles("")
	if err != nil {
		t.Fatal(err)
	}
	t.Logf("files=%d", len(files))
	if len(files) == 0 {
		t.Fatal("tidak ada file terdeteksi")
	}
	for _, f := range files {
		inspect, err := tb.InspectFile("", f.Name)
		if err != nil {
			t.Logf("inspect %s: %v", f.Name, err)
			continue
		}
		t.Logf("inspect %s: rows=%v sheets=%v", f.Name, inspect["total_rows"], inspect["sheets"])
		header, err := tb.DetectHeader("", f.Name, "")
		if err != nil {
			t.Fatalf("detect_header %s: %v", f.Name, err)
		}
		t.Logf("detect_header %s: %v", f.Name, header["headers"])
		prev, err := tb.PreviewSheet("", f.Name, "", 2)
		if err != nil {
			t.Fatalf("preview %s: %v", f.Name, err)
		}
		t.Logf("preview %s: %v", f.Name, prev["preview"])
	}
	// Check low stock on produk_stok.csv if exists
	if _, err := os.Stat(folder + "/produk_stok.csv"); err == nil {
		res, err := tb.Execute("", "check_low_stock", map[string]any{
			"file": "produk_stok.csv", "stock_column": "stok_saat_ini", "min_column": "stok_minimum",
		})
		if err != nil {
			t.Fatalf("check_low_stock: %v", err)
		}
		t.Logf("low_stock: %v", res)
	}
	// Path traversal must fail.
	if _, err := tb.Execute("", "read_header", map[string]any{"file": "../secret.csv"}); err == nil {
		t.Fatal("path traversal harus ditolak")
	}
}
