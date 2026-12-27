package datatools

import (
	"archive/zip"
	"os"
	"path/filepath"
	"testing"
)

func writeZip(t *testing.T, path string, files map[string]string) {
	t.Helper()
	f, err := os.Create(path)
	if err != nil {
		t.Fatal(err)
	}
	w := zip.NewWriter(f)
	for name, content := range files {
		fw, err := w.Create(name)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := fw.Write([]byte(content)); err != nil {
			t.Fatal(err)
		}
	}
	if err := w.Close(); err != nil {
		t.Fatal(err)
	}
	_ = f.Close()
}

func setupFormats(t *testing.T) *Toolbox {
	t.Helper()
	dir := t.TempDir()
	storeDir := filepath.Join(dir, "store-1")
	if err := os.MkdirAll(storeDir, 0o755); err != nil {
		t.Fatal(err)
	}
	write := func(name, content string) {
		_ = os.WriteFile(filepath.Join(storeDir, name), []byte(content), 0o644)
	}
	write("data.tsv", "produk\tstok\nBakso\t8\nMi Ayam\t12\n")
	write("judul.txt", "Laporan Toko\nDibuat 2026\n\nproduk;stok;harga\nBakso;8;25000\nMi Ayam;12;18000\n")
	xlsx := map[string]string{
		"xl/workbook.xml": `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Stok" r:id="rId1"/></sheets></workbook>`,
		"xl/_rels/workbook.xml.rels": `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
		"xl/sharedStrings.xml": `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>produk</t></si><si><t>stok</t></si><si><t>Bakso</t></si><si><t>Mi Ayam</t></si></sst>`,
		"xl/worksheets/sheet1.xml": `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>
<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>
<row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"><v>8</v></c></row>
<row r="3"><c r="A3" t="s"><v>3</v></c><c r="B3"><f>SUM(B2:B2)</f><v>8</v></c></row>
</sheetData></worksheet>`,
	}
	writeZip(t, filepath.Join(storeDir, "stok.xlsx"), xlsx)
	ods := map[string]string{
		"content.xml": `<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:spreadsheet><table:table table:name="Sheet1"><table:table-row><table:table-cell><text:p>produk</text:p></table:table-cell><table:table-cell><text:p>stok</text:p></table:table-cell></table:table-row><table:table-row><table:table-cell><text:p>Bakso</text:p></table:table-cell><table:table-cell><text:p>8</text:p></table:table-cell></table:table-row></table:table></office:spreadsheet></office:body></office:document-content>`,
	}
	writeZip(t, filepath.Join(storeDir, "stok.ods"), ods)
	return NewToolbox(dir)
}

func TestInspectFileFormats(t *testing.T) {
	tb := setupFormats(t)
	for _, f := range []string{"data.tsv", "judul.txt", "stok.xlsx", "stok.ods"} {
		res, err := tb.Execute("store-1", "inspect_file", map[string]any{"file": f})
		if err != nil {
			t.Fatalf("%s: %v", f, err)
		}
		out := res.(map[string]any)
		if out["total_rows"].(int) == 0 {
			t.Fatalf("%s: total_rows 0", f)
		}
	}
}

func TestDetectHeaderSkipsTitleRows(t *testing.T) {
	tb := setupFormats(t)
	res, err := tb.Execute("store-1", "detect_header", map[string]any{"file": "judul.txt"})
	if err != nil {
		t.Fatal(err)
	}
	out := res.(map[string]any)
	if out["header_row"].(int) != 3 {
		t.Fatalf("header_row = %v, mau 3", out["header_row"])
	}
	headers := out["headers"].([]string)
	if len(headers) != 3 || headers[0] != "produk" {
		t.Fatalf("headers tidak sesuai: %+v", headers)
	}
}

func TestPreviewRowsXLSXAndTSV(t *testing.T) {
	tb := setupFormats(t)
	res, err := tb.Execute("store-1", "preview_rows", map[string]any{"file": "stok.xlsx", "limit": 1})
	if err != nil {
		t.Fatal(err)
	}
	out := res.(map[string]any)
	preview := out["preview"].([]map[string]string)
	if len(preview) != 1 || preview[0]["produk"] != "Bakso" || preview[0]["stok"] != "8" {
		t.Fatalf("preview xlsx tidak sesuai: %+v", preview)
	}
	res, err = tb.Execute("store-1", "preview_rows", map[string]any{"file": "data.tsv"})
	if err != nil {
		t.Fatal(err)
	}
	preview = res.(map[string]any)["preview"].([]map[string]string)
	if len(preview) != 2 || preview[0]["produk"] != "Bakso" {
		t.Fatalf("preview tsv tidak sesuai: %+v", preview)
	}
}

func TestReadRowsPagination(t *testing.T) {
	tb := setupFormats(t)
	res, err := tb.Execute("store-1", "read_rows", map[string]any{"file": "stok.xlsx", "offset": 1, "limit": 1})
	if err != nil {
		t.Fatal(err)
	}
	rows := res.(map[string]any)["rows"].([]map[string]string)
	if len(rows) != 1 || rows[0]["produk"] != "Mi Ayam" {
		t.Fatalf("read_rows tidak sesuai: %+v", rows)
	}
}

func TestSearchDataAllSheets(t *testing.T) {
	tb := setupFormats(t)
	res, err := tb.Execute("store-1", "search_data", map[string]any{"file": "stok.xlsx", "query": "mi ayam"})
	if err != nil {
		t.Fatal(err)
	}
	matches := res.(map[string]any)["matches"].([]map[string]any)
	if len(matches) != 1 || matches[0]["value"] != "Mi Ayam" {
		t.Fatalf("search tidak sesuai: %+v", matches)
	}
}

func TestReadFormulasXLSX(t *testing.T) {
	tb := setupFormats(t)
	res, err := tb.Execute("store-1", "read_formulas", map[string]any{"file": "stok.xlsx"})
	if err != nil {
		t.Fatal(err)
	}
	formulas := res.(map[string]any)["formulas"].([]FormulaCell)
	if len(formulas) != 1 || formulas[0].Formula != "SUM(B2:B2)" || formulas[0].Value != "8" {
		t.Fatalf("formula tidak sesuai: %+v", formulas)
	}
}

func TestUnsupportedXLS(t *testing.T) {
	tb := setupFormats(t)
	if _, err := tb.Execute("store-1", "inspect_file", map[string]any{"file": "lama.xls"}); err == nil {
		t.Fatal("file tidak ada harus error")
	}
}
