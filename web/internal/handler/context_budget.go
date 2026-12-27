package handler

import (
	"fmt"
	"os"
	"strconv"
	"strings"
	"sync"
)

type ModelLimit struct {
	ContextWindow int
	OutputReserve int
}

func limitFromEnv() ModelLimit {
	c, _ := strconv.Atoi(strings.TrimSpace(os.Getenv("KENARI_CONTEXT_WINDOW")))
	o, _ := strconv.Atoi(strings.TrimSpace(os.Getenv("KENARI_OUTPUT_TOKENS")))
	if c <= 0 {
		c = 128000
	}
	if o <= 0 {
		o = 8000
	}
	return ModelLimit{ContextWindow: c, OutputReserve: o}
}

func estimateTokens(text string) int {
	n := len([]rune(text))
	est := n / 4
	if est < 1 && n > 0 {
		est = 1
	}
	return est
}

type ContextBudget struct {
	ContextWindow int
	OutputReserve int
	Margin        int
	InputBudget   int
	SystemTokens  int
	Dynamic       int
	HistoryCap    int
	ToolCap       int
	CompactAt     int
	CompactTarget int
}

func hitungAnggaran(limit ModelLimit, systemTokens int) ContextBudget {
	margin := int(0.05 * float64(limit.ContextWindow))
	b := limit.ContextWindow - limit.OutputReserve - margin
	d := b - systemTokens
	history := int(0.40 * float64(d))
	if d < 0 {
		history = 0
	}
	return ContextBudget{
		ContextWindow: limit.ContextWindow,
		OutputReserve: limit.OutputReserve,
		Margin:        margin,
		InputBudget:   b,
		SystemTokens:  systemTokens,
		Dynamic:       d,
		HistoryCap:    history,
		ToolCap:       d - history,
		CompactAt:     int(0.75 * float64(b)),
		CompactTarget: int(0.50 * float64(b)),
	}
}

func tokenMessages(msgs []chatMessage) int {
	total := 0
	for _, m := range msgs {
		total += estimateTokens(m.Content)
		for _, tc := range m.ToolCalls {
			total += estimateTokens(tc.Function.Arguments) + 8
		}
	}
	return total
}

// pangkasRiwayat membuang pesan terlama sambil menjaga pasangan tool call/result.
func pangkasRiwayat(msgs []chatMessage, capTokens int, compactAt, compactTarget int) []chatMessage {
	if len(msgs) == 0 {
		return msgs
	}
	// jangan memisahkan tool result dari assistant tool_calls sebelumnya
	groups := [][]chatMessage{}
	for i := 0; i < len(msgs); i++ {
		if msgs[i].Role == "assistant" && len(msgs[i].ToolCalls) > 0 {
			g := []chatMessage{msgs[i]}
			for i+1 < len(msgs) && msgs[i+1].Role == "tool" {
				i++
				g = append(g, msgs[i])
			}
			groups = append(groups, g)
		} else {
			groups = append(groups, []chatMessage{msgs[i]})
		}
	}
	build := func(gs [][]chatMessage) []chatMessage {
		out := []chatMessage{}
		for _, g := range gs {
			out = append(out, g...)
		}
		return out
	}
	total := tokenMessages(msgs)
	target := capTokens
	if total > compactAt {
		target = compactTarget
		if target > capTokens {
			target = capTokens
		}
	}
	for len(groups) > 1 && total > target {
		removed := groups[0]
		groups = groups[1:]
		total -= tokenMessages(removed)
	}
	return build(groups)
}

type ToolResultStore struct {
	mu    sync.Mutex
	store map[string]string
	seq   int
}

func NewToolResultStore() *ToolResultStore {
	return &ToolResultStore{store: map[string]string{}}
}

// SimpanHasilTool memotong hasil tool sesuai anggaran, menyimpan versi lengkap dengan result_id.
func (s *ToolResultStore) SimpanHasilTool(hasil string, maxTokens int) (string, string) {
	if maxTokens < 32 {
		maxTokens = 32
	}
	maxBytes := maxTokens * 4
	if len(hasil) <= maxBytes {
		return hasil, ""
	}
	s.mu.Lock()
	s.seq++
	id := fmt.Sprintf("res-%d", s.seq)
	s.store[id] = hasil
	s.mu.Unlock()
	potong := hasil
	if len(potong) > maxBytes {
		potong = potong[:maxBytes]
	}
	lines := strings.Split(potong, "\n")
	if len(lines) > 51 {
		lines = lines[:50]
	}
	return strings.Join(lines, "\n") + fmt.Sprintf("\n...[terpotong, result_id=%s]", id), id
}

func (s *ToolResultStore) Ambil(id string) (string, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	v, ok := s.store[id]
	return v, ok
}

type UsageTracker struct {
	mu     sync.Mutex
	byKey  map[string]int
	byTask map[string]int
}

func NewUsageTracker() *UsageTracker {
	return &UsageTracker{byKey: map[string]int{}, byTask: map[string]int{}}
}

func (u *UsageTracker) Catat(storeID, taskID string, tokens int) {
	u.mu.Lock()
	defer u.mu.Unlock()
	u.byKey[storeID] += tokens
	if taskID != "" {
		u.byTask[storeID+":"+taskID] += tokens
	}
}

func (u *UsageTracker) TotalStore(storeID string) int {
	u.mu.Lock()
	defer u.mu.Unlock()
	return u.byKey[storeID]
}
