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
