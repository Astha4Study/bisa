package datatools

import (
	"fmt"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestWhatsAppDraftsNormalizesNumbersAndLimitsToTen(t *testing.T) {
	dir := t.TempDir()
	storeDir := filepath.Join(dir, "store-1")
	if err := os.MkdirAll(storeDir, 0o755); err != nil {
		t.Fatal(err)
	}
	var b strings.Builder
	b.WriteString("pelanggan,no_wa,tagihan,status\n")
	for i := 1; i <= 12; i++ {
		b.WriteString(fmt.Sprintf("Pelanggan %d,0812-0000-%04d,Rp %d.000,belum\n", i, i, i))
	}
	b.WriteString("Tanpa Nomor,,Rp 1.000,belum\n")
	if err := os.WriteFile(filepath.Join(storeDir, "pelanggan.csv"), []byte(b.String()), 0o644); err != nil {
		t.Fatal(err)
	}
	tb := NewToolbox(dir)
	res, err := tb.Execute("store-1", "whatsapp_drafts", map[string]any{
		"file":          "pelanggan.csv",
		"template":      "Halo {nama}, tagihan Anda {tagihan}.",
		"filter_column": "status",
		"filter_value":  "belum",
	})
	if err != nil {
		t.Fatal(err)
	}
	out := res.(map[string]any)
	if out["status"] != "ok" {
		t.Fatalf("status = %v, mau ok", out["status"])
	}
	rows := out["rows"].([]map[string]any)
	if len(rows) != 10 {
		t.Fatalf("rows = %d, mau 10 (maksimal)", len(rows))
	}
	if out["total"] != 12 || out["missing_number"] != 1 || out["truncated"] != true {
		t.Fatalf("ringkasan tidak sesuai: total=%v missing=%v truncated=%v", out["total"], out["missing_number"], out["truncated"])
	}
	first := rows[0]
	if first["nama"] != "Pelanggan 1" || first["nomor"] != "6281200000001" {
		t.Fatalf("baris pertama tidak sesuai: %+v", first)
	}
	wantPesan := "Halo Pelanggan 1, tagihan Anda Rp 1.000."
	if first["pesan"] != wantPesan {
		t.Fatalf("pesan = %q, mau %q", first["pesan"], wantPesan)
	}
	link := first["url"].(string)
	if !strings.HasPrefix(link, "https://wa.me/6281200000001?text=") {
		t.Fatalf("url tidak sesuai format: %s", link)
	}
	u, err := url.Parse(link)
	if err != nil || u.Query().Get("text") != wantPesan {
		t.Fatalf("query text tidak sesuai: %s (%v)", link, err)
	}
}

func TestWhatsAppDraftsTotalAmountAndReference(t *testing.T) {
	dir := t.TempDir()
	storeDir := filepath.Join(dir, "store-1")
	if err := os.MkdirAll(storeDir, 0o755); err != nil {
		t.Fatal(err)
	}
	csv := "pelanggan,no_wa,no_faktur,sisa_utang,status\n" +
		"Ibu Sari,0812-3456-7890,INV-204,\"Rp 850.000\",Belum Lunas\n" +
		"Pak Budi,0812-9999-8888,INV-205,\"Rp 1.200.000\",Belum Lunas\n" +
		"Dewi,0812-0000-0001,INV-206,\"Rp 350.000\",Belum Lunas\n" +
		"Tanpa Nomor,,INV-207,\"Rp 9.000.000\",Belum Lunas\n"
	if err := os.WriteFile(filepath.Join(storeDir, "piutang.csv"), []byte(csv), 0o644); err != nil {
		t.Fatal(err)
	}
	res, err := NewToolbox(dir).Execute("store-1", "whatsapp_drafts", map[string]any{
		"file":     "piutang.csv",
		"template": "Halo {nama}, faktur {no_faktur} sisa utang Rp{sisa_utang}.",
		"limit":    2,
	})
	if err != nil {
		t.Fatal(err)
	}
	out := res.(map[string]any)
	if out["status"] != "ok" {
		t.Fatalf("status = %v, mau ok", out["status"])
	}
	if out["total_amount"] != int64(2050000) {
		t.Fatalf("total_amount = %v, mau 2050000 (jumlah baris yang ditampilkan)", out["total_amount"])
	}
	rows := out["rows"].([]map[string]any)
	if len(rows) != 2 {
		t.Fatalf("rows = %d, mau 2", len(rows))
	}
	if rows[0]["referensi"] != "INV-204" {
		t.Fatalf("referensi = %v, mau INV-204", rows[0]["referensi"])
	}
}

func TestWhatsAppDraftsTopOneDebtorSortedAndTemplateResolved(t *testing.T) {
	dir := t.TempDir()
	storeDir := filepath.Join(dir, "store-1")
	if err := os.MkdirAll(storeDir, 0o755); err != nil {
		t.Fatal(err)
	}
	csv := "nama,no_wa,sisa_utang,status\n" +
		"Siti,081200000002,750000,Belum Lunas\n" +
		"Agus,081200000003,1200000,Belum Lunas\n" +
		"Budi,081200000004,500000,Belum Lunas\n"
	if err := os.WriteFile(filepath.Join(storeDir, "utang.csv"), []byte(csv), 0o644); err != nil {
		t.Fatal(err)
	}
	res, err := NewToolbox(dir).Execute("store-1", "whatsapp_drafts", map[string]any{
		"file":        "utang.csv",
		"template":    "Halo {nama}, izin mengingatkan sisa utang Anda sebesar Rp{sum(Sisa Utang)} yang belum lunas. Terima kasih.",
		"sort_column": "sisa_utang",
		"sort_order":  "desc",
		"limit":       1,
	})
	if err != nil {
		t.Fatal(err)
	}
	out := res.(map[string]any)
	if out["status"] != "ok" {
		t.Fatalf("status = %v, mau ok", out["status"])
	}
	if out["total"] != 1 || out["shown"] != 1 {
		t.Fatalf("total=%v shown=%v, mau 1", out["total"], out["shown"])
	}
	if out["total_amount"] != int64(1200000) {
		t.Fatalf("total_amount = %v, mau 1200000 (hanya penerima terpilih)", out["total_amount"])
	}
	rows := out["rows"].([]map[string]any)
	if len(rows) != 1 || rows[0]["nama"] != "Agus" {
		t.Fatalf("harus hanya utang terbesar (Agus), dapat %+v", rows)
	}
	pesan := rows[0]["pesan"].(string)
	if strings.Contains(pesan, "{") || strings.Contains(pesan, "}") {
		t.Fatalf("placeholder template harus ter-resolve: %q", pesan)
	}
	if !strings.Contains(pesan, "1200000") && !strings.Contains(pesan, "1.200.000") {
		t.Fatalf("pesan harus memuat nominal utang Agus: %q", pesan)
	}
}

func TestWhatsAppDraftsNoNumberReturnsHelpfulStatus(t *testing.T) {
	tb := setupData(t)
	dir := t.TempDir()
	storeDir := filepath.Join(dir, "store-1")
	if err := os.MkdirAll(storeDir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(storeDir, "tanpa_wa.csv"), []byte("pelanggan,tagihan\nBudi,50000\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(storeDir, "wa_kosong.csv"), []byte("pelanggan,wa\nBudi,-\nSari,\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	_ = tb

	t.Run("tanpa kolom nomor", func(t *testing.T) {
		res, err := NewToolbox(dir).Execute("store-1", "whatsapp_drafts", map[string]any{
			"file":     "tanpa_wa.csv",
			"template": "Halo {nama}",
		})
		if err != nil {
			t.Fatal(err)
		}
		out := res.(map[string]any)
		if out["status"] != "no_number" {
			t.Fatalf("status = %v, mau no_number", out["status"])
		}
		if len(out["rows"].([]map[string]any)) != 0 {
			t.Fatal("baris harus kosong saat tidak ada nomor")
		}
		msg := strings.ToLower(out["message"].(string))
		if !strings.Contains(msg, "nomor") || !strings.Contains(msg, "whatsapp") {
			t.Fatalf("pesan tidak menjelaskan nomor WhatsApp: %q", out["message"])
		}
	})

	t.Run("kolom nomor kosong atau tidak valid", func(t *testing.T) {
		res, err := NewToolbox(dir).Execute("store-1", "whatsapp_drafts", map[string]any{
			"file":     "wa_kosong.csv",
			"template": "Halo {nama}",
		})
		if err != nil {
			t.Fatal(err)
		}
		out := res.(map[string]any)
		if out["status"] != "no_number" {
			t.Fatalf("status = %v, mau no_number", out["status"])
		}
		if out["missing_number"] != 2 {
			t.Fatalf("missing_number = %v, mau 2", out["missing_number"])
		}
	})
}

func TestNormalizeWhatsAppNumber(t *testing.T) {
	cases := map[string]string{
		"+62 812-3456-7890":  "6281234567890",
		"0812 3456 7890":     "6281234567890",
		"6281234567890":      "6281234567890",
		"81234567890":        "6281234567890",
		"(62) 812-3456-7890": "6281234567890",
	}
	for in, want := range cases {
		got, ok := normalizeWhatsAppNumber(in)
		if !ok || got != want {
			t.Fatalf("normalize %q = %q (%v), mau %q", in, got, ok, want)
		}
	}
	for _, bad := range []string{"", "-", "12345", "abc", "0812"} {
		if got, ok := normalizeWhatsAppNumber(bad); ok {
			t.Fatalf("nomor %q seharusnya tidak valid, dapat %q", bad, got)
		}
	}
}
