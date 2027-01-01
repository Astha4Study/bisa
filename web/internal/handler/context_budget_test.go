package handler

import (
	"strings"
	"testing"
)

func TestHitungAnggaran(t *testing.T) {
	b := hitungAnggaran(ModelLimit{ContextWindow: 128000, OutputReserve: 8000}, 6000)
	if b.Margin != 6400 {
		t.Fatalf("margin = %d", b.Margin)
	}
	if b.InputBudget != 113600 {
		t.Fatalf("B = %d", b.InputBudget)
	}
	if b.HistoryCap != 43040 {
		t.Fatalf("riwayat = %d, mau 43040", b.HistoryCap)
	}
	if b.CompactAt != 85200 {
		t.Fatalf("compactAt = %d, mau 85200", b.CompactAt)
	}
	if b.CompactTarget != 56800 {
		t.Fatalf("compactTarget = %d, mau 56800", b.CompactTarget)
	}
}

func TestAutoCompactOtomatisSaatMelewatiAmbang(t *testing.T) {
	budget := ContextBudget{
		ContextWindow: 1000, OutputReserve: 100, Margin: 50,
		InputBudget: 850, CompactAt: 600, CompactTarget: 350,
	}
	msgs := []chatMessage{
		{Role: "system", Content: strings.Repeat("s", 200)},
		{Role: "user", Content: strings.Repeat("u", 400)},
		{Role: "assistant", Content: strings.Repeat("a", 400)},
		{Role: "user", Content: strings.Repeat("b", 400)},
		{Role: "assistant", Content: strings.Repeat("c", 400)},
		{Role: "user", Content: "cek data terbaru"},
		{Role: "assistant", ToolCalls: []toolCall{{ID: "t1", Function: toolFunction{Name: "read_rows", Arguments: "{}"}}}},
		{Role: "tool", ToolCallID: "t1", Content: strings.Repeat("x", 1600)},
	}
	totalAwal := tokenMessages(msgs)
	if totalAwal <= budget.CompactAt {
		t.Fatalf("fixture harus melewati ambang: total=%d ambang=%d", totalAwal, budget.CompactAt)
	}
	out, compacted := autoCompactMessages(msgs, budget, false)
	if !compacted {
		t.Fatal("kompaksi otomatis harus terpicu saat token melewati CompactAt")
	}
	if got := tokenMessages(out); got > budget.CompactTarget+40 {
		t.Fatalf("setelah kompaksi token = %d, mau <= target %d", got, budget.CompactTarget)
	}
	if out[0].Role != "system" || out[0].Content != msgs[0].Content {
		t.Fatal("system prompt harus dipertahankan")
	}
	adaUserTerbaru := false
	for _, m := range out {
		if m.Role == "user" && m.Content == "cek data terbaru" {
			adaUserTerbaru = true
		}
	}
	if !adaUserTerbaru {
		t.Fatalf("pesan user terbaru tidak boleh ikut terbuang: %+v", out)
	}
	for i, m := range out {
		if m.Role == "tool" && (i == 0 || out[i-1].Role != "assistant" || len(out[i-1].ToolCalls) == 0) {
			t.Fatalf("pasangan tool call/result rusak: %+v", out)
		}
	}
}

func TestAutoCompactTidakJalanDiBawahAmbang(t *testing.T) {
	budget := ContextBudget{InputBudget: 850, CompactAt: 600, CompactTarget: 350}
	msgs := []chatMessage{
		{Role: "system", Content: "sys"},
		{Role: "user", Content: "halo"},
		{Role: "assistant", Content: "hai"},
	}
	out, compacted := autoCompactMessages(msgs, budget, false)
	if compacted || len(out) != len(msgs) {
		t.Fatalf("di bawah ambang tidak boleh dikompaksi: compacted=%v len=%d", compacted, len(out))
	}
}

func TestAutoCompactPaksaSaatOverflowTetapDiBawahInputBudget(t *testing.T) {
	budget := ContextBudget{ContextWindow: 1000, OutputReserve: 100, InputBudget: 850, CompactAt: 600, CompactTarget: 350}
	msgs := []chatMessage{
		{Role: "system", Content: strings.Repeat("s", 200)},
		{Role: "user", Content: "pertanyaan sekarang"},
		{Role: "assistant", ToolCalls: []toolCall{{ID: "a", Function: toolFunction{Name: "preview_rows", Arguments: "{}"}}}},
		{Role: "tool", ToolCallID: "a", Content: strings.Repeat("A", 2000)},
		{Role: "assistant", ToolCalls: []toolCall{{ID: "b", Function: toolFunction{Name: "preview_rows", Arguments: "{}"}}}},
		{Role: "tool", ToolCallID: "b", Content: strings.Repeat("B", 2000)},
	}
	out, compacted := autoCompactMessages(msgs, budget, true)
	if !compacted {
		t.Fatal("force compaction harus jalan")
	}
	if got := tokenMessages(out); got > budget.InputBudget {
		t.Fatalf("token setelah force compaction = %d, masih di atas InputBudget %d", got, budget.InputBudget)
	}
	adaPertanyaan := false
	for _, m := range out {
		if m.Role == "user" && m.Content == "pertanyaan sekarang" {
			adaPertanyaan = true
		}
	}
	if !adaPertanyaan {
		t.Fatal("pertanyaan user aktif harus dipertahankan")
	}
	for i, m := range out {
		if m.Role == "tool" && (i == 0 || out[i-1].Role != "assistant" || len(out[i-1].ToolCalls) == 0) {
			t.Fatalf("pasangan tool call/result rusak: %+v", out)
		}
	}
}

func TestPangkasRiwayatMenjagaPasanganTool(t *testing.T) {
	msgs := []chatMessage{
		{Role: "user", Content: strings.Repeat("a", 400)},
		{Role: "assistant", Content: strings.Repeat("b", 400)},
		{Role: "user", Content: "baru"},
		{Role: "assistant", ToolCalls: []toolCall{{ID: "1", Function: toolFunction{Name: "list_files", Arguments: "{}"}}}},
		{Role: "tool", ToolCallID: "1", Content: strings.Repeat("c", 400)},
	}
	out := pangkasRiwayat(msgs, 50, 60, 30)
	for i, m := range out {
		if m.Role == "tool" && (i == 0 || out[i-1].Role != "assistant") {
			t.Fatalf("tool result terpisah dari tool call: %+v", out)
		}
	}
	if len(out) >= len(msgs) {
		t.Fatalf("riwayat harus dipangkas: %d", len(out))
	}
}

func TestSimpanHasilToolMemotongDanMenyimpanLengkap(t *testing.T) {
	store := NewToolResultStore()
	panjang := strings.Repeat("baris data\n", 200)
	terpotong, id := store.SimpanHasilTool(panjang, 50)
	if id == "" || !strings.Contains(terpotong, "result_id=") {
		t.Fatalf("hasil harus dipotong dengan result_id: %q", terpotong)
	}
	if len(terpotong) >= len(panjang) {
		t.Fatal("hasil tidak terpotong")
	}
	asli, ok := store.Ambil(id)
	if !ok || asli != panjang {
		t.Fatal("versi lengkap harus tersimpan")
	}
}

func TestUsageTrackerPerStore(t *testing.T) {
	u := NewUsageTracker()
	u.Catat("store-1", "task-a", 120)
	u.Catat("store-1", "task-b", 80)
	u.Catat("store-2", "task-a", 50)
	if u.TotalStore("store-1") != 200 || u.TotalStore("store-2") != 50 {
		t.Fatalf("usage salah: %d %d", u.TotalStore("store-1"), u.TotalStore("store-2"))
	}
}
