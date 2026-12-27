package handler

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/datatools"
	"bisa/pkg/response"
)

const agenUtamaPrompt = "Kamu Agen Utama BISA, asisten usaha UMKM. Jawab langsung jika bisa, misalnya sapaan atau pertanyaan umum. Panggil kumpulkan_data hanya jika jawaban butuh data usaha. Panggil susun_aksi hanya jika user meminta draf atau tindakan. Jika susun_aksi butuh data, panggil kumpulkan_data dulu dan tunggu hasilnya. Jika permintaan tidak jelas, tanyakan satu hal. Jangan mengarang data. Jawab dalam bahasa user. Selalu gunakan bahasa Indonesia dalam jawaban akhir."

// ChatHandler mem-proxy percakapan Chat Agent ke API Kenari (OpenAI-compatible).
type ChatHandler struct {
	apiKey       string
	baseURL      string
	defaultModel string
	models       []string
	client       *http.Client
	limit        ModelLimit
	toolResults  *ToolResultStore
	usage        *UsageTracker
}

func NewChatHandler(apiKey, baseURL, defaultModel string, models []string) *ChatHandler {
	if len(models) == 0 && defaultModel != "" {
		models = []string{defaultModel}
	}
	return &ChatHandler{
		apiKey:       apiKey,
		baseURL:      strings.TrimRight(baseURL, "/"),
		defaultModel: defaultModel,
		models:       models,
		client:       &http.Client{Timeout: 60 * time.Second},
		limit:        limitFromEnv(),
		toolResults:  NewToolResultStore(),
		usage:        NewUsageTracker(),
	}
}

type chatMessage struct {
	Role       string     `json:"role"`
	Content    string     `json:"content,omitempty"`
	ToolCalls  []toolCall `json:"tool_calls,omitempty"`
	ToolCallID string     `json:"tool_call_id,omitempty"`
}

type toolCall struct {
	ID       string       `json:"id"`
	Type     string       `json:"type"`
	Function toolFunction `json:"function"`
}

type toolFunction struct {
	Name      string `json:"name"`
	Arguments string `json:"arguments"`
}

type chatRequest struct {
	Model    string        `json:"model"`
	Messages []chatMessage `json:"messages"`
	Mode     string        `json:"mode"`
	StoreID  string        `json:"store_id,omitempty"`
	Folders  []string      `json:"folders,omitempty"`
}

type subAgentResult struct {
	Name   string `json:"name"`
	Result string `json:"result"`
}

type chatData struct {
	Reply         string           `json:"reply"`
	Model         string           `json:"model"`
	SubAgents     []subAgentResult `json:"sub_agents,omitempty"`
	NeedsApproval bool             `json:"needs_approval,omitempty"`
	ActionLabel   string           `json:"action_label,omitempty"`
	ToolsCalled   []string         `json:"tools_called,omitempty"`
}

type llmResponse struct {
	Content   string
	ToolCalls []toolCall
	Err       error
}

// Models mengembalikan daftar model yang bisa dipilih di UI.
func (h *ChatHandler) Models(c *fiber.Ctx) error {
	return response.OK(c, fiber.Map{"models": h.models, "default": h.defaultModel})
}

func toolDefinitions() []map[string]any {
	defs := []map[string]any{
		{
			"type": "function",
			"function": map[string]any{
				"name":        "kumpulkan_data",
				"description": "Panggil HANYA jika jawaban membutuhkan data usaha nyata (misalnya stok, penjualan, tagihan, pelanggan). JANGAN panggil untuk sapaan, obrolan umum, atau pertanyaan yang bisa dijawab tanpa data usaha. WAJIB panggil tool ini sebelum menjawab atau bertanya balik jika pertanyaan menyebut stok/penjualan/tagihan/data usaha. Jika data tidak tersedia, sub-agent akan mengatakan belum ada data.",
				"parameters": map[string]any{
					"type": "object",
					"properties": map[string]any{
						"tujuan":         map[string]any{"type": "string", "description": "Tujuan pengumpulan data."},
						"data_dibutuhkan": map[string]any{"type": "string", "description": "Jenis data usaha yang dibutuhkan."},
					},
					"required": []string{"tujuan", "data_dibutuhkan"},
				},
			},
		},
		{
			"type": "function",
			"function": map[string]any{
				"name":        "susun_aksi",
				"description": "Panggil HANYA jika pengguna meminta draf atau tindakan nyata (misalnya pengingat, pesan, dokumen, PO). JANGAN panggil untuk pertanyaan informasi biasa. WAJIB panggil tool ini saat pengguna meminta membuat pengingat/draf/tindakan; jangan hanya bertanya balik. Jika membutuhkan data usaha, panggil kumpulkan_data lebih dulu dan tunggu hasilnya. Aksi berisiko hanya menghasilkan draf yang menunggu persetujuan Owner.",
				"parameters": map[string]any{
					"type": "object",
					"properties": map[string]any{
						"tujuan":          map[string]any{"type": "string", "description": "Tujuan aksi/draf."},
						"data_pendukung":  map[string]any{"type": "string", "description": "Data pendukung dari hasil kumpulkan_data atau konteks."},
					},
					"required": []string{"tujuan", "data_pendukung"},
				},
			},
		},
	}
	return append(defs, dataToolDefinitions()...)
}

// Chat menjalankan orkestrasi tool-calling non-streaming.
func (h *ChatHandler) Chat(c *fiber.Ctx) error {
	if strings.TrimSpace(h.apiKey) == "" || strings.TrimSpace(h.baseURL) == "" {
		return response.Fail(c, fiber.StatusServiceUnavailable, "CHAT_NOT_CONFIGURED", "Kenari API belum dikonfigurasi.")
	}
	var req chatRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_BODY", "Format permintaan tidak valid.")
	}
	model := strings.TrimSpace(req.Model)
	if model == "" {
		model = h.defaultModel
	}
	if len(req.Messages) == 0 || strings.TrimSpace(req.Messages[len(req.Messages)-1].Content) == "" {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_BODY", "Pesan tidak boleh kosong.")
	}

	res := h.runAgent(c.UserContext(), model, req, func(map[string]any) {})
	if res.err != nil && res.reply == "" {
		return response.Fail(c, fiber.StatusBadGateway, "CHAT_UPSTREAM_ERROR", res.err.Error())
	}
	return response.OK(c, chatData{
		Reply:         res.reply,
		Model:         model,
		SubAgents:     res.subAgents,
		NeedsApproval: res.needsApproval,
		ActionLabel:   res.actionLabel,
		ToolsCalled:   res.toolsCalled,
	})
}

// ChatStream mengirim event orkestrasi dan jawaban akhir via SSE.
func (h *ChatHandler) ChatStream(c *fiber.Ctx) error {
	if strings.TrimSpace(h.apiKey) == "" || strings.TrimSpace(h.baseURL) == "" {
		return response.Fail(c, fiber.StatusServiceUnavailable, "CHAT_NOT_CONFIGURED", "Kenari API belum dikonfigurasi.")
	}
	var req chatRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_BODY", "Format permintaan tidak valid.")
	}
	model := strings.TrimSpace(req.Model)
	if model == "" {
		model = h.defaultModel
	}
	if len(req.Messages) == 0 || strings.TrimSpace(req.Messages[len(req.Messages)-1].Content) == "" {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_BODY", "Pesan tidak boleh kosong.")
	}

	c.Set("Content-Type", "text/event-stream; charset=utf-8")
	c.Set("Cache-Control", "no-cache")
	c.Set("Connection", "keep-alive")

	ctx := c.UserContext()
	c.Context().SetBodyStreamWriter(func(w *bufio.Writer) {
		var mu sync.Mutex
		emit := func(ev map[string]any) {
			mu.Lock()
			defer mu.Unlock()
			_ = tulisSSE(w, ev)
		}
		res := h.runAgent(ctx, model, req, emit)
		mu.Lock()
		_ = tulisSSE(w, map[string]any{
			"type":           "done",
			"content":        res.reply,
			"model":          model,
			"needs_approval": res.needsApproval,
			"action_label":   res.actionLabel,
			"tools_called":   res.toolsCalled,
			"context_tokens": res.contextTokens,
			"context_limit":  res.contextLimit,
		})
		mu.Unlock()
	})
	return nil
}

type agentResult struct {
	reply         string
	subAgents     []subAgentResult
	needsApproval bool
	actionLabel   string
	toolsCalled   []string
	contextTokens int
	contextLimit  int
	err           error
}

func (h *ChatHandler) runAgent(
	ctx context.Context,
	model string,
	req chatRequest,
	emit func(map[string]any),
) agentResult {
	userMsg := strings.TrimSpace(req.Messages[len(req.Messages)-1].Content)
	storeID := strings.TrimSpace(req.StoreID)
	res := agentResult{}

	ctx, cancel := context.WithTimeout(ctx, 55*time.Second)
	defer cancel()

	systemContent := agenUtamaPrompt + " Kamu dapat membaca daftar dan isi file di folder sumber terpilih milik pengguna melalui tool data lokal (list_files, inspect_file, preview_rows, dll). Jika ditanya file apa yang bisa dibaca, panggil list_files lalu sebutkan nama file yang dikembalikan. store_id (dari sesi, jangan diubah): " + storeID
	tools := toolDefinitions()
	toolsJSON, _ := json.Marshal(tools)
	sysTokens := estimateTokens(systemContent) + estimateTokens(string(toolsJSON))
	budget := hitungAnggaran(h.limit, sysTokens)
	if budget.Dynamic <= 0 {
		res.err = fmt.Errorf("permintaan terlalu panjang untuk context window model")
		res.reply = "Pesan terlalu panjang atau context window model tidak cukup. Ringkas pesan atau jadikan file."
		emit(map[string]any{"type": "error", "message": res.reply})
		return res
	}
	history := pangkasRiwayat(req.Messages[:len(req.Messages)-1], budget.HistoryCap, budget.CompactAt, budget.CompactTarget)
	messages := make([]chatMessage, 0, len(history)+8)
	messages = append(messages, chatMessage{Role: "system", Content: systemContent})
	messages = append(messages, history...)
	messages = append(messages, req.Messages[len(req.Messages)-1])
	toolbox := datatools.NewToolboxFolders(req.Folders)
	dataTools := map[string]bool{
		"list_files": true, "inspect_file": true, "detect_header": true, "preview_rows": true,
		"read_rows": true, "profile_data": true, "filter_rows": true, "aggregate_data": true,
		"join_tables": true, "check_low_stock": true, "list_receivables": true, "search_data": true,
		"read_header": true,
	}
	maxRounds := 4

	for round := 0; round < maxRounds; round++ {
		if err := ctx.Err(); err != nil {
			res.err = err
			res.reply = "Permintaan dihentikan oleh pengguna."
			emit(map[string]any{"type": "error", "message": "permintaan dihentikan"})
			emit(map[string]any{"type": "delta", "content": res.reply})
			return res
		}
		emit(map[string]any{"type": "status", "stage": "agen_utama", "status": "berjalan", "putaran": round + 1})
		var out llmResponse
		for percobaan := 0; percobaan < 2; percobaan++ {
			out = h.callKenariWithTools(ctx, model, messages, tools)
			if out.Err != nil && percobaan == 0 && strings.Contains(strings.ToLower(out.Err.Error()), "context") {
				// context overflow: padatkan riwayat lalu coba ulang sekali
				sisa := messages[1:]
				padat := pangkasRiwayat(sisa, budget.CompactTarget, budget.CompactAt, budget.CompactTarget)
				messages = append([]chatMessage{{Role: "system", Content: systemContent}}, padat...)
				continue
			}
			if out.Err == nil || ctx.Err() != nil {
				break
			}
		}
		res.contextTokens = tokenMessages(messages) + estimateTokens(out.Content)
		res.contextLimit = h.limit.ContextWindow
		h.usage.Catat(storeID, "", res.contextTokens)
		if out.Err != nil {
			res.err = out.Err
			if res.reply == "" {
				res.reply = "Maaf, layanan AI sedang bermasalah. Silakan coba lagi."
			}
			emit(map[string]any{"type": "error", "message": out.Err.Error()})
			emit(map[string]any{"type": "delta", "content": res.reply})
			return res
		}
		if len(out.ToolCalls) == 0 {
			res.reply = strings.TrimSpace(out.Content)
			emit(map[string]any{"type": "status", "stage": "agen_utama", "status": "selesai"})
			if res.reply != "" {
				emit(map[string]any{"type": "delta", "content": res.reply})
			}
			return res
		}

		// Tambahkan pesan asisten berisi tool_calls.
		messages = append(messages, chatMessage{
			Role:      "assistant",
			Content:   out.Content,
			ToolCalls: out.ToolCalls,
		})

		// Catat tool call nyata dari LLM sebagai aktivitas.
		namaTool := make([]string, 0, len(out.ToolCalls))
		for _, tc := range out.ToolCalls {
			namaTool = append(namaTool, tc.Function.Name)
		}
		emit(map[string]any{"type": "thinking", "steps": []string{"Agen Utama memanggil tool: " + strings.Join(namaTool, ", ")}})

		// Jalankan tool call pada respons ini secara paralel.
		results := make([]string, len(out.ToolCalls))
		toolNames := make([]string, len(out.ToolCalls))
		subResults := make([]subAgentResult, len(out.ToolCalls))
		var wg sync.WaitGroup
		for i, call := range out.ToolCalls {
			wg.Add(1)
			go func(idx int, tc toolCall) {
				defer wg.Done()
				name := tc.Function.Name
				args := parseArgs(tc.Function.Arguments)
				toolNames[idx] = name
				displayName := "Pengumpul Data"
				if name == "susun_aksi" {
					displayName = "Penyusun Aksi"
				}
				tujuan := args["tujuan"]
				emit(map[string]any{
					"type":   "agent_status",
					"id":     tc.ID,
					"agent":  displayName,
					"tool":   name,
					"tujuan": tujuan,
					"status": "berjalan",
				})
				toolCtx, toolCancel := context.WithTimeout(ctx, 20*time.Second)
				defer toolCancel()
				var hasil string
				var err error
				if dataTools[name] {
					var argMap map[string]any
					_ = json.Unmarshal([]byte(tc.Function.Arguments), &argMap)
					if argMap == nil {
						argMap = map[string]any{}
					}
					if len(req.Folders) == 0 {
						hasil = "TOOL_ERROR: belum ada folder sumber yang dipilih di Sumber Database & Folder Lokal"
					} else {
						res, e := toolbox.Execute(storeID, name, argMap)
						if e != nil {
							err = e
						} else {
							b, _ := json.Marshal(res)
							hasil = string(b)
						}
					}
				} else {
					hasil, err = h.jalankanTool(toolCtx, model, name, args, userMsg, storeID)
				}
				if err != nil {
					hasil = "TOOL_ERROR: " + err.Error()
				}
				results[idx] = hasil
				status := "selesai"
				if err != nil {
					status = "gagal"
				}
				emit(map[string]any{
					"type":   "agent_status",
					"id":     tc.ID,
					"agent":  displayName,
					"tool":   name,
					"tujuan": tujuan,
					"status": status,
					"hasil":  hasil,
				})
				subResults[idx] = subAgentResult{Name: displayName, Result: hasil}
			}(i, call)
		}
		wg.Wait()
		for i := range out.ToolCalls {
			res.toolsCalled = append(res.toolsCalled, toolNames[i])
			res.subAgents = append(res.subAgents, subResults[i])
			if toolNames[i] == "susun_aksi" {
				res.needsApproval = true
				res.actionLabel = "Setujui Draf Aksi"
			}
		}

		perTool := budget.ToolCap / max(1, len(out.ToolCalls))
		for i, call := range out.ToolCalls {
			terpotong, _ := h.toolResults.SimpanHasilTool(results[i], perTool)
			messages = append(messages, chatMessage{
				Role:       "tool",
				ToolCallID: call.ID,
				Content:    terpotong,
			})
		}
	}

	res.reply = "Maaf, proses berpikir terlalu panjang. Silakan persempit pertanyaan Anda."
	emit(map[string]any{"type": "delta", "content": res.reply})
	return res
}

func parseArgs(raw string) map[string]string {
	out := map[string]string{}
	var parsed map[string]any
	if err := json.Unmarshal([]byte(raw), &parsed); err == nil {
		for k, v := range parsed {
			if s, ok := v.(string); ok {
				out[k] = s
			}
		}
	}
	if len(out) == 0 {
		out["tujuan"] = raw
		out["data_dibutuhkan"] = raw
		out["data_pendukung"] = raw
	}
	return out
}

func (h *ChatHandler) jalankanTool(
	ctx context.Context,
	model, name string,
	args map[string]string,
	userMsg, storeID string,
) (string, error) {
	tujuan := args["tujuan"]
	detail := args["data_dibutuhkan"]
	if name == "susun_aksi" {
		detail = args["data_pendukung"]
	}
	system := "Kamu sub-agent " + name + ". Tujuan: " + tujuan + ". Detail: " + detail + ". store_id: " + storeID + ". Jika data usaha tidak tersedia, katakan dengan jelas \"belum ada data\". Dilarang mengarang angka. Untuk susun_aksi, hasilkan draf saja, jangan mengirim atau mengeksekusi. Jawab ringkas dalam bahasa Indonesia."
	var reply string
	var err error
	for percobaan := 0; percobaan < 2; percobaan++ {
		reply, err = h.callKenari(ctx, model, []chatMessage{
			{Role: "system", Content: system},
			{Role: "user", Content: userMsg},
		})
		if err == nil || ctx.Err() != nil {
			break
		}
	}
	if err != nil {
		return "", err
	}
	return strings.TrimSpace(reply), nil
}

func (h *ChatHandler) callKenariWithTools(
	ctx context.Context,
	model string,
	messages []chatMessage,
	tools []map[string]any,
) llmResponse {
	body, err := json.Marshal(map[string]any{
		"model":       model,
		"messages":    messages,
		"tools":       tools,
		"tool_choice": "auto",
	})
	if err != nil {
		return llmResponse{Err: fmt.Errorf("gagal menyiapkan permintaan")}
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, h.baseURL+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return llmResponse{Err: fmt.Errorf("gagal membuat permintaan ke Kenari")}
	}
	req.Header.Set("Content-Type", "application/json; charset=utf-8")
	req.Header.Set("Authorization", "Bearer "+h.apiKey)

	resp, err := h.client.Do(req)
	if err != nil {
		return llmResponse{Err: fmt.Errorf("tidak dapat menghubungi layanan Kenari")}
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	if err != nil {
		return llmResponse{Err: fmt.Errorf("gagal membaca balasan Kenari")}
	}
	var upstream struct {
		Choices []struct {
			Message struct {
				Content   string     `json:"content"`
				ToolCalls []toolCall `json:"tool_calls"`
			} `json:"message"`
		} `json:"choices"`
		Error *struct {
			Message string `json:"message"`
		} `json:"error"`
	}
	if err := json.Unmarshal(raw, &upstream); err != nil {
		return llmResponse{Err: fmt.Errorf("balasan Kenari tidak dikenali")}
	}
	if resp.StatusCode >= 400 || upstream.Error != nil || len(upstream.Choices) == 0 {
		msg := "Layanan Kenari menolak permintaan."
		if upstream.Error != nil && upstream.Error.Message != "" {
			msg = upstream.Error.Message
		}
		return llmResponse{Err: fmt.Errorf("%s", msg)}
	}
	return llmResponse{
		Content:   upstream.Choices[0].Message.Content,
		ToolCalls: upstream.Choices[0].Message.ToolCalls,
	}
}

func (h *ChatHandler) callKenari(ctx context.Context, model string, messages []chatMessage) (string, error) {
	body, err := json.Marshal(map[string]any{
		"model":    model,
		"messages": messages,
	})
	if err != nil {
		return "", fmt.Errorf("gagal menyiapkan permintaan")
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, h.baseURL+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return "", fmt.Errorf("gagal membuat permintaan ke Kenari")
	}
	req.Header.Set("Content-Type", "application/json; charset=utf-8")
	req.Header.Set("Authorization", "Bearer "+h.apiKey)

	resp, err := h.client.Do(req)
	if err != nil {
		return "", fmt.Errorf("tidak dapat menghubungi layanan Kenari")
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	if err != nil {
		return "", fmt.Errorf("gagal membaca balasan Kenari")
	}
	var upstream struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
		Error *struct {
			Message string `json:"message"`
		} `json:"error"`
	}
	if err := json.Unmarshal(raw, &upstream); err != nil {
		return "", fmt.Errorf("balasan Kenari tidak dikenali")
	}
	if resp.StatusCode >= 400 || upstream.Error != nil || len(upstream.Choices) == 0 {
		msg := "Layanan Kenari menolak permintaan."
		if upstream.Error != nil && upstream.Error.Message != "" {
			msg = upstream.Error.Message
		}
		return "", fmt.Errorf("%s", msg)
	}
	return upstream.Choices[0].Message.Content, nil
}

func tulisSSE(w *bufio.Writer, v any) error {
	b, err := json.Marshal(v)
	if err != nil {
		return err
	}
	if _, err := fmt.Fprintf(w, "data: %s\n\n", b); err != nil {
		return err
	}
	return w.Flush()
}
