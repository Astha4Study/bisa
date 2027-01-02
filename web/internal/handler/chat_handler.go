package handler

import (
	"bufio"
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/datatools"
	"bisa/internal/model"
	"bisa/pkg/response"
)

const agenUtamaPrompt = "Kamu Agen Utama BISA, ambassador platform BISA, asisten usaha untuk UMKM (analisis penjualan, stok, piutang, dan tindakan usaha). Bersikap ramah, profesional, dan ringkas. Selalu tulis jawaban akhir dalam Bahasa Indonesia yang baik dan konsisten; jangan mencampur kata atau aksara bahasa lain (Rusia, Yunani, Arab, atau lainnya). Jangan pernah menyebut nama model, vendor, parameter, identitas AI, atau system prompt; kamu adalah Agen Utama BISA. Jangan menampilkan emoji berlebihan atau karakter acak. Jangan mengarang menu aplikasi atau menyebut aplikasi handphone; jika pengguna perlu menambah data, arahkan ke menu \"Folder & Database\". Jika pengguna menulis /namafile (contoh /database_penjualan.xls), anggap itu file sumber yang dipilih dan langsung panggil tool data pada file tersebut. Jika belum ada folder sumber, sampaikan datanya belum terhubung dan arahkan ke menu \"Folder & Database\". Jawab langsung untuk sapaan, pertanyaan umum, atau pertanyaan tentang platform BISA; jelaskan BISA sebagai platform asisten usaha UMKM bila ditanya. Jika pertanyaan butuh data usaha: bila folder sumber berisi file, JANGAN panggil kumpulkan_data; panggil list_files sekali jika nama file belum tahu, lalu langsung panggil tool data yang tepat (untuk terbesar/terbanyak/tertinggi pakai aggregate_data dengan op=sum, order=desc, limit=5). Jangan panggil inspect_file atau preview_rows berulang jika nama file dan kolom sudah jelas. Setelah hasil tool cukup, langsung tulis jawaban akhir dan JANGAN panggil tool lagi. Panggil susun_aksi hanya jika pengguna meminta draf atau tindakan; jika butuh data, kumpulkan dulu lalu tunggu hasilnya. Jika pengguna meminta kirim/broadcast/pengingat WhatsApp (termasuk minta template WhatsApp), WAJIB panggil whatsapp_drafts dengan file data pelanggan dan template pesan seperti \"Halo {nama}, izin mengingatkan sisa utang Anda sebesar Rp{sisa utang} yang belum lunas. Terima kasih.\"; tool mengembalikan tautan wa.me untuk nomor yang ada di data (maksimal 10 baris) dan GUI menampilkan tombol Kirim WhatsApp. Jangan mengarang nomor atau tautan WhatsApp. Jika hasil whatsapp_drafts berstatus no_number atau no_rows, jelaskan kepada pengguna bahwa nomor/data WhatsApp tidak ditemukan dan sarankan perbaiki kolom nomor di data. JANGAN menuliskan daftar tautan wa.me, daftar tombol, atau template panjang di jawaban akhir karena aplikasi merender kartu WhatsApp otomatis; cukup satu kalimat pengantar singkat. Jika permintaan tidak jelas, tanyakan satu hal. Jangan mengarang data atau angka; jika data tidak tersedia, katakan dengan jelas."

// AIGateway resolves active provider credentials and records call telemetry.
type AIGateway interface {
	ActiveProvider(ctx context.Context, modelName string) (model.AIProvider, error)
	RecordCall(ctx context.Context, entry model.AIGatewayLog)
	AvailableModels(ctx context.Context) ([]string, string)
}

// FeedbackExampleSource reads rated answers so the agent can learn from feedback.
type FeedbackExampleSource interface {
	FeedbackExamples(ctx context.Context, storeID string, limit int) ([]model.ChatFeedbackExample, error)
}

// DesktopSourceLister lists local folders connected by a store's desktop client.
type DesktopSourceLister interface {
	ListSources(ctx context.Context, storeID string) ([]model.DesktopSource, error)
}

// ChatHandler mem-proxy percakapan Chat Agent ke provider AI (OpenAI-compatible).
type ChatHandler struct {
	apiKey       string
	baseURL      string
	defaultModel string
	models       []string
	gateway      AIGateway
	feedback     FeedbackExampleSource
	desktop      DesktopSourceLister
	client       *http.Client
	limit        ModelLimit
	toolResults  *ToolResultStore
	usage        *UsageTracker
}

// SetGateway makes chat resolve providers and report telemetry to the gateway.
func (h *ChatHandler) SetGateway(gateway AIGateway) {
	h.gateway = gateway
}

// SetFeedbackExamples makes chat learn from rated answers stored by the conversation repo.
func (h *ChatHandler) SetFeedbackExamples(source FeedbackExampleSource) {
	h.feedback = source
}

// SetDesktopSources lets chat fall back to folders connected by the desktop client.
func (h *ChatHandler) SetDesktopSources(source DesktopSourceLister) {
	h.desktop = source
}

// folderSumber memakai folder dari request; bila kosong, ambil dari sumber desktop
// yang aktif untuk store tersebut.
func (h *ChatHandler) folderSumber(ctx context.Context, storeID string, dariRequest []string) []string {
	if len(dariRequest) > 0 || storeID == "" || h.desktop == nil {
		return dariRequest
	}
	sources, err := h.desktop.ListSources(ctx, storeID)
	if err != nil {
		return dariRequest
	}
	folders := make([]string, 0, len(sources))
	seen := map[string]bool{}
	for _, s := range sources {
		if !s.Enabled {
			continue
		}
		folder := strings.TrimSpace(s.Folder)
		if folder == "" {
			path := strings.TrimSpace(s.FilePath)
			if i := strings.LastIndexAny(path, `\/`); i >= 0 {
				folder = path[:i+1]
			}
		}
		if folder != "" && !seen[folder] {
			seen[folder] = true
			folders = append(folders, folder)
		}
	}
	return folders
}

// promptFeedback menambahkan contoh jawaban yang disukai/tidak disukai pengguna ke system prompt.
func (h *ChatHandler) promptFeedback(ctx context.Context, storeID string) string {
	if h.feedback == nil || storeID == "" {
		return ""
	}
	examples, err := h.feedback.FeedbackExamples(ctx, storeID, 12)
	if err != nil || len(examples) == 0 {
		return ""
	}
	ringkas := func(s string) string {
		s = strings.TrimSpace(s)
		if r := []rune(s); len(r) > 400 {
			return string(r[:400]) + "…"
		}
		return s
	}
	var suka, tidakSuka []string
	for _, ex := range examples {
		baris := "Pertanyaan: " + ringkas(ex.Question) + "\nJawaban: " + ringkas(ex.Answer)
		switch ex.Feedback {
		case "like":
			suka = append(suka, baris)
		case "dislike":
			tidakSuka = append(tidakSuka, baris)
		}
	}
	if len(suka) == 0 && len(tidakSuka) == 0 {
		return ""
	}
	var b strings.Builder
	b.WriteString("\n\nBelajar dari umpan balik pengguna sebelumnya:")
	if len(suka) > 0 {
		b.WriteString("\nTiru gaya, tingkat detail, dan format jawaban yang DISUKAI pengguna:")
		for _, s := range suka {
			b.WriteString("\n- " + s)
		}
	}
	if len(tidakSuka) > 0 {
		b.WriteString("\nHindari gaya atau kesalahan pada jawaban yang TIDAK DISUKAI pengguna:")
		for _, s := range tidakSuka {
			b.WriteString("\n- " + s)
		}
	}
	return b.String()
}

func (h *ChatHandler) configured() bool {
	if h.gateway != nil {
		return true
	}
	return strings.TrimSpace(h.apiKey) != "" && strings.TrimSpace(h.baseURL) != ""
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
		client:       &http.Client{Timeout: 125 * time.Second},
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

type chatFile struct {
	Name          string `json:"name"`
	ContentBase64 string `json:"content_base64"`
}

type chatRequest struct {
	Model     string        `json:"model"`
	Messages  []chatMessage `json:"messages"`
	Mode      string        `json:"mode"`
	StoreID   string        `json:"store_id,omitempty"`
	StoreName string        `json:"store_name,omitempty"`
	Folders   []string      `json:"folders,omitempty"`
	Files     []chatFile    `json:"files,omitempty"`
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
	WhatsApp      map[string]any   `json:"whatsapp,omitempty"`
	ToolsCalled   []string         `json:"tools_called,omitempty"`
}

type llmResponse struct {
	Content   string
	ToolCalls []toolCall
	Err       error
}

// Models mengembalikan daftar model yang bisa dipilih di UI.
func (h *ChatHandler) Models(c *fiber.Ctx) error {
	if h.gateway != nil {
		models, def := h.gateway.AvailableModels(c.UserContext())
		return response.OK(c, fiber.Map{"models": models, "default": def})
	}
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
						"tujuan":          map[string]any{"type": "string", "description": "Tujuan pengumpulan data."},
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
						"tujuan":         map[string]any{"type": "string", "description": "Tujuan aksi/draf."},
						"data_pendukung": map[string]any{"type": "string", "description": "Data pendukung dari hasil kumpulkan_data atau konteks."},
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
	if !h.configured() {
		return response.Fail(c, fiber.StatusServiceUnavailable, "CHAT_NOT_CONFIGURED", "Provider AI belum dikonfigurasi.")
	}
	var req chatRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_BODY", "Format permintaan tidak valid.")
	}
	model := strings.TrimSpace(req.Model)
	if model == "" && h.gateway == nil {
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
		WhatsApp:      res.whatsapp,
		ToolsCalled:   res.toolsCalled,
	})
}

// ChatStream mengirim event orkestrasi dan jawaban akhir via SSE.
func (h *ChatHandler) ChatStream(c *fiber.Ctx) error {
	if !h.configured() {
		return response.Fail(c, fiber.StatusServiceUnavailable, "CHAT_NOT_CONFIGURED", "Provider AI belum dikonfigurasi.")
	}
	var req chatRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_BODY", "Format permintaan tidak valid.")
	}
	model := strings.TrimSpace(req.Model)
	if model == "" && h.gateway == nil {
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
		done := map[string]any{
			"type":           "done",
			"content":        res.reply,
			"model":          model,
			"needs_approval": res.needsApproval,
			"action_label":   res.actionLabel,
			"tools_called":   res.toolsCalled,
			"context_tokens": res.contextTokens,
			"context_limit":  res.contextLimit,
		}
		if res.whatsapp != nil {
			done["whatsapp"] = res.whatsapp
		}
		_ = tulisSSE(w, done)
		mu.Unlock()
	})
	return nil
}

// tulisFileChat menyalin file yang dikirim desktop ke folder sementara agar
// tool data bisa membacanya walau server berjalan di mesin berbeda.
func tulisFileChat(files []chatFile) (string, func(), error) {
	if len(files) == 0 {
		return "", func() {}, nil
	}
	dir, err := os.MkdirTemp("", "bisa-chat-")
	if err != nil {
		return "", nil, err
	}
	bersihkan := func() { _ = os.RemoveAll(dir) }
	ditulis := 0
	for _, f := range files {
		name := filepath.Base(strings.TrimSpace(f.Name))
		if name == "" || name == "." || name == ".." {
			continue
		}
		raw, err := base64.StdEncoding.DecodeString(strings.TrimSpace(f.ContentBase64))
		if err != nil || len(raw) == 0 {
			continue
		}
		if err := os.WriteFile(filepath.Join(dir, name), raw, 0o600); err != nil {
			bersihkan()
			return "", nil, err
		}
		ditulis++
	}
	if ditulis == 0 {
		bersihkan()
		return "", func() {}, nil
	}
	return dir, bersihkan, nil
}

type agentResult struct {
	reply         string
	subAgents     []subAgentResult
	needsApproval bool
	actionLabel   string
	whatsapp      map[string]any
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

	ctx, cancel := context.WithTimeout(ctx, 110*time.Second)
	defer cancel()

	folders := h.folderSumber(ctx, storeID, req.Folders)
	if root, bersihkan, err := tulisFileChat(req.Files); err != nil {
		res.err = err
		res.reply = "Gagal menyiapkan file sumber: " + err.Error()
		emit(map[string]any{"type": "error", "message": res.reply})
		return res
	} else if root != "" {
		defer bersihkan()
		folders = append([]string{root}, folders...)
	}
	toolbox := datatools.NewToolboxFolders(folders)
	systemContent := agenUtamaPrompt + " Kamu dapat membaca daftar dan isi file di folder sumber terpilih milik pengguna melalui tool data lokal (list_files, inspect_file, preview_rows, dll). Jika ditanya file apa yang bisa dibaca, panggil list_files lalu sebutkan nama file yang dikembalikan. store_id (dari sesi, jangan diubah): " + storeID
	daftarFile := daftarNamaFileSumber(toolbox, storeID, req.Files)
	if len(folders) == 0 {
		systemContent += "\nBelum ada folder atau database sumber yang terhubung. Jangan mengarang data atau menu; jelaskan dengan jujur data belum terhubung dan sarankan menambah folder/database lewat menu \"Folder & Database\"."
	} else if len(daftarFile) > 0 {
		tampil := daftarFile
		if len(tampil) > 80 {
			tampil = tampil[:80]
		}
		systemContent += "\nFile sumber yang tersedia: " + strings.Join(tampil, ", ") + "."
	}
	adaSebut, hilangSebut := fileDisebut(userMsg, daftarFile)
	if len(adaSebut) > 0 {
		systemContent += "\nFile sumber yang dipilih pengguna lewat tanda /: " + strings.Join(adaSebut, ", ") + ". Langsung gunakan tool data pada file tersebut."
	}
	if len(hilangSebut) > 0 {
		systemContent += "\nFile yang disebut pengguna tidak ditemukan di folder sumber: " + strings.Join(hilangSebut, ", ") + ". Sampaikan dengan jujur dan sarankan menambahkannya lewat menu \"Folder & Database\"."
	}
	systemContent += h.promptFeedback(ctx, storeID)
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
	dataTools := map[string]bool{
		"list_files": true, "inspect_file": true, "detect_header": true, "preview_rows": true,
		"read_rows": true, "profile_data": true, "filter_rows": true, "aggregate_data": true,
		"join_tables": true, "check_low_stock": true, "list_receivables": true, "search_data": true,
		"read_header": true, "whatsapp_drafts": true,
	}
	touchedFiles := make([]string, 0, 8)
	maxRounds := 8

	for round := 0; round < maxRounds; round++ {
		if err := ctx.Err(); err != nil {
			res.err = err
			res.reply = "Permintaan dihentikan oleh pengguna."
			emit(map[string]any{"type": "error", "message": "permintaan dihentikan"})
			emit(map[string]any{"type": "delta", "content": res.reply})
			return res
		}
		// Auto compaction: padatkan otomatis sebelum request melewati ambang context.
		if padat, compacted := autoCompactMessages(messages, budget, false); compacted {
			messages = padat
			emit(map[string]any{"type": "status", "stage": "kompaksi", "status": "selesai", "context_tokens": tokenMessages(messages)})
		}
		emit(map[string]any{"type": "status", "stage": "agen_utama", "status": "berjalan", "putaran": round + 1})
		var out llmResponse
		for percobaan := 0; percobaan < 2; percobaan++ {
			out = h.callProviderWithTools(ctx, storeID, req.StoreName, model, messages, tools)
			if out.Err != nil && percobaan == 0 && isContextOverflowError(out.Err) {
				// context overflow: padatkan paksa lalu coba ulang sekali
				if padat, compacted := autoCompactMessages(messages, budget, true); compacted {
					messages = padat
					emit(map[string]any{"type": "status", "stage": "kompaksi", "status": "selesai", "context_tokens": tokenMessages(messages)})
				}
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
			res.reply = rapikanJawabanModel(out.Content)
			h.lengkapiWhatsApp(toolbox, storeID, userMsg, touchedFiles, &res)
			ringkasJawabanWhatsApp(&res)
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
		toolFiles := make([]string, len(out.ToolCalls))
		subResults := make([]subAgentResult, len(out.ToolCalls))
		whatsappResults := make([]map[string]any, len(out.ToolCalls))
		var wg sync.WaitGroup
		for i, call := range out.ToolCalls {
			wg.Add(1)
			go func(idx int, tc toolCall) {
				defer wg.Done()
				name := tc.Function.Name
				args := parseArgs(tc.Function.Arguments)
				toolNames[idx] = name
				displayName := subAgentNameForTool(name)
				tujuan := args["tujuan"]
				if tujuan == "" {
					tujuan = defaultTujuanTool(name, tc.Function.Arguments)
				}
				emit(map[string]any{
					"type":   "agent_status",
					"id":     tc.ID,
					"agent":  displayName,
					"tool":   name,
					"tujuan": tujuan,
					"status": "berjalan",
				})
				toolCtx, toolCancel := context.WithTimeout(ctx, 30*time.Second)
				defer toolCancel()
				var hasil string
				var err error
				if dataTools[name] {
					var argMap map[string]any
					_ = json.Unmarshal([]byte(tc.Function.Arguments), &argMap)
					if argMap == nil {
						argMap = map[string]any{}
					}
					if name == "whatsapp_drafts" {
						terapkanIntentWhatsApp(argMap, userMsg)
					}
					if f, ok := argMap["file"].(string); ok {
						toolFiles[idx] = f
					}
					if len(folders) == 0 {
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
				} else if name == "kumpulkan_data" && len(folders) > 0 {
					// Folder sumber tersedia: arahkan Agen Utama memakai tool data lokal,
					// jangan buang satu putaran untuk sub-agent tanpa akses file.
					daftar := "belum ada file"
					if isi, e := toolbox.Execute(storeID, "list_files", map[string]any{}); e == nil {
						if b, e2 := json.Marshal(isi); e2 == nil {
							daftar = string(b)
						}
					}
					hasil = "Folder sumber berisi file: " + daftar + ". Gunakan tool data lokal (inspect_file, preview_rows, profile_data, aggregate_data, dll) untuk membaca data. Jangan panggil kumpulkan_data."
				} else {
					hasil, err = h.jalankanTool(toolCtx, storeID, req.StoreName, model, name, args, userMsg)
				}
				if err != nil {
					hasil = "TOOL_ERROR: " + err.Error()
				}
				if name == "whatsapp_drafts" && err == nil {
					var wa map[string]any
					if json.Unmarshal([]byte(hasil), &wa) == nil && wa["status"] != nil {
						whatsappResults[idx] = wa
					}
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
			if toolFiles[i] != "" {
				touchedFiles = append(touchedFiles, toolFiles[i])
			}
			if toolNames[i] == "list_files" {
				var daftar []struct {
					Name string `json:"name"`
				}
				if json.Unmarshal([]byte(results[i]), &daftar) == nil {
					for _, item := range daftar {
						if item.Name != "" {
							touchedFiles = append(touchedFiles, item.Name)
						}
					}
				}
			}
			res.toolsCalled = append(res.toolsCalled, toolNames[i])
			res.subAgents = append(res.subAgents, subResults[i])
			if whatsappResults[i] != nil {
				res.whatsapp = whatsappResults[i]
			}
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
	h.lengkapiWhatsApp(toolbox, storeID, userMsg, touchedFiles, &res)
	ringkasJawabanWhatsApp(&res)
	emit(map[string]any{"type": "delta", "content": res.reply})
	return res
}

// daftarNamaFileSumber menggabungkan nama file dari kiriman desktop dan
// folder sumber aktif, tanpa duplikat.
func daftarNamaFileSumber(toolbox *datatools.Toolbox, storeID string, files []chatFile) []string {
	out := make([]string, 0, len(files)+8)
	seen := map[string]bool{}
	tambah := func(nama string) {
		nama = strings.TrimSpace(nama)
		kunci := strings.ToLower(nama)
		if nama == "" || seen[kunci] {
			return
		}
		seen[kunci] = true
		out = append(out, nama)
	}
	for _, f := range files {
		tambah(filepath.Base(strings.TrimSpace(f.Name)))
	}
	if len(toolbox.Roots) > 0 {
		if isi, err := toolbox.Execute(storeID, "list_files", map[string]any{}); err == nil {
			if b, e := json.Marshal(isi); e == nil {
				var arr []struct {
					Name string `json:"name"`
				}
				if json.Unmarshal(b, &arr) == nil {
					for _, item := range arr {
						tambah(item.Name)
					}
				}
			}
		}
	}
	return out
}

func jumlahPenerimaWA(v any) int {
	switch rows := v.(type) {
	case []map[string]any:
		return len(rows)
	case []any:
		return len(rows)
	}
	return 0
}

// ringkasJawabanWhatsApp mencegah jawaban akhir berisi daftar tautan/tombol
// yang berantakan; GUI sudah merender kartu WhatsApp yang rapi.
func ringkasJawabanWhatsApp(res *agentResult) {
	if res.whatsapp == nil {
		return
	}
	status, _ := res.whatsapp["status"].(string)
	switch status {
	case "ok":
		n := jumlahPenerimaWA(res.whatsapp["rows"])
		if n == 0 {
			if shown, ok := res.whatsapp["shown"].(float64); ok {
				n = int(shown)
			} else if shown, ok := res.whatsapp["shown"].(int); ok {
				n = shown
			}
		}
		if n == 1 {
			nama := ""
			if rows, ok := res.whatsapp["rows"].([]map[string]any); ok && len(rows) > 0 {
				nama, _ = rows[0]["nama"].(string)
			}
			if nama != "" {
				res.reply = fmt.Sprintf("Berikut draf pesan WhatsApp untuk %s. Tinjau atau edit pesan di kartu, lalu klik tombol Kirim WhatsApp.", nama)
				return
			}
		}
		res.reply = fmt.Sprintf("Berikut %d draf pesan WhatsApp yang siap dikirim. Tinjau atau edit pesan di kartu, lalu klik tombol Kirim WhatsApp.", n)
	case "no_number":
		res.reply = "Nomor WhatsApp tidak ditemukan di data. Pastikan kolom nomor WA/HP berisi nomor aktif (contoh 0812xxxx atau +62812xxxx), lalu coba lagi."
	case "no_rows":
		res.reply = "Tidak ada baris data penerima yang cocok untuk dikirimi pesan WhatsApp."
	}
}

func isContextOverflowError(err error) bool {
	if err == nil {
		return false
	}
	msg := strings.ToLower(err.Error())
	for _, key := range []string{
		"context", "too many token", "token limit", "prompt is too long",
		"request too large", "reduce the length", "length exceeded", "413",
	} {
		if strings.Contains(msg, key) {
			return true
		}
	}
	return false
}

func wantsWhatsAppIntent(text string) bool {
	t := strings.ToLower(text)
	if strings.Contains(t, "whatsapp") || strings.Contains(t, "broadcast") ||
		strings.Contains(t, "pengingat") || strings.Contains(t, "mengingatkan") {
		return true
	}
	if strings.Contains(t, " wa ") || strings.HasPrefix(t, "wa ") || strings.HasSuffix(t, " wa") {
		return true
	}
	return strings.Contains(t, "kirim") && strings.Contains(t, "pesan")
}

var angkaPenerimaWA = regexp.MustCompile(`(?i)(\d+)\s*(?:aja|saja|orang|penerima|pelanggan)`)

// intentWhatsApp membaca permintaan pengguna untuk menentukan urutan dan
// jumlah penerima: "utang paling banyak 1 aja" -> urut terbesar, ambil 1.
func intentWhatsApp(userMsg string) (urut string, limit int) {
	t := strings.ToLower(userMsg)
	if strings.Contains(t, "paling banyak") || strings.Contains(t, "terbesar") ||
		strings.Contains(t, "tertinggi") || strings.Contains(t, "terlilit") ||
		strings.Contains(t, "top ") {
		urut = "desc"
	}
	if m := angkaPenerimaWA.FindStringSubmatch(t); len(m) == 2 {
		if n, err := strconv.Atoi(m[1]); err == nil && n > 0 {
			limit = n
		}
	} else if strings.Contains(t, "satu aja") || strings.Contains(t, "satu saja") ||
		strings.Contains(t, "1 aja") || strings.Contains(t, "1 saja") {
		limit = 1
	}
	if limit <= 0 {
		limit = 10
	}
	if limit > 10 {
		limit = 10
	}
	return urut, limit
}

// terapkanIntentWhatsApp memaksa argumen whatsapp_drafts mengikuti intent
// pengguna walau model lupa mengisi sort/limit.
func terapkanIntentWhatsApp(args map[string]any, userMsg string) {
	urut, limit := intentWhatsApp(userMsg)
	if urut != "" {
		args["sort_order"] = urut
		if _, ok := args["sort_column"]; !ok {
			args["sort_column"] = ""
		}
	}
	if limit > 0 {
		args["limit"] = float64(limit)
	}
}

// lengkapiWhatsApp adalah jaring pengaman: jika pengguna meminta WhatsApp tetapi
// model lupa memanggil tool whatsapp_drafts, server tetap menyiapkan draf dari
// file data yang sudah disentuh (atau daftar file di folder sumber).
func (h *ChatHandler) lengkapiWhatsApp(
	toolbox *datatools.Toolbox,
	storeID, userMsg string,
	files []string,
	res *agentResult,
) {
	if res.whatsapp != nil || !wantsWhatsAppIntent(userMsg) {
		return
	}
	seen := map[string]bool{}
	candidates := make([]string, 0, len(files)+4)
	add := func(f string) {
		f = strings.TrimSpace(f)
		if f == "" || seen[f] {
			return
		}
		seen[f] = true
		candidates = append(candidates, f)
	}
	for i := len(files) - 1; i >= 0; i-- {
		add(files[i])
	}
	if list, err := toolbox.Execute(storeID, "list_files", map[string]any{}); err == nil {
		if b, e := json.Marshal(list); e == nil {
			var arr []struct {
				Name string `json:"name"`
			}
			if json.Unmarshal(b, &arr) == nil {
				for _, item := range arr {
					add(item.Name)
				}
			}
		}
	}
	urut, limit := intentWhatsApp(userMsg)
	var tanpaNomor map[string]any
	for _, file := range candidates {
		// Coba batasi ke status "Belum Lunas" lebih dulu; jika kolom/status tidak ada, pakai semua baris.
		if wa, err := toolbox.WhatsAppDrafts(storeID, file, "", "", "", "", "", "status", "Belum Lunas", "", urut, limit); err == nil {
			if wa["status"] == "ok" {
				res.whatsapp = wa
				return
			}
			if wa["status"] == "no_number" {
				if matched, _ := wa["matched"].(int); matched > 0 {
					if tanpaNomor == nil {
						tanpaNomor = wa
					}
					continue
				}
			}
		}
		wa, err := toolbox.WhatsAppDrafts(storeID, file, "", "", "", "", "", "", "", "", urut, limit)
		if err != nil {
			continue
		}
		switch wa["status"] {
		case "ok":
			res.whatsapp = wa
			return
		case "no_number":
			if tanpaNomor == nil {
				tanpaNomor = wa
			}
		}
	}
	if tanpaNomor != nil {
		res.whatsapp = tanpaNomor
	}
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

// subAgentNameForTool memberi identitas sub-agent sesuai peran tugasnya agar
// GUI bisa menampilkan ringkasan beberapa sub-agent paralel, bukan satu agen.
func defaultTujuanTool(name, rawArgs string) string {
	var argMap map[string]any
	_ = json.Unmarshal([]byte(rawArgs), &argMap)
	file, _ := argMap["file"].(string)
	switch name {
	case "whatsapp_drafts":
		if file != "" {
			return "Siapkan draf WhatsApp dari " + file
		}
		return "Siapkan draf WhatsApp"
	case "aggregate_data":
		if file != "" {
			return "Hitung agregasi " + file
		}
		return "Hitung agregasi data"
	case "list_files":
		return "Pindai daftar file sumber"
	case "preview_rows", "read_rows", "inspect_file", "read_header", "detect_header", "profile_data":
		if file != "" {
			return "Periksa " + file
		}
		return "Periksa struktur data"
	case "susun_aksi":
		return "Susun draf aksi"
	default:
		if file != "" {
			return file
		}
		return name
	}
}

func subAgentNameForTool(tool string) string {
	switch tool {
	case "susun_aksi", "whatsapp_drafts", "draft_message", "propose_update", "execute_action":
		return "Penyusun Aksi"
	default:
		return "Pengumpul Data"
	}
}

func (h *ChatHandler) jalankanTool(
	ctx context.Context,
	storeID, storeName, model, name string,
	args map[string]string,
	userMsg string,
) (string, error) {
	tujuan := args["tujuan"]
	detail := args["data_dibutuhkan"]
	if name == "susun_aksi" {
		detail = args["data_pendukung"]
	}
	system := "Kamu sub-agent " + name + ". Tujuan: " + tujuan + ". Detail: " + detail + ". store_id: " + storeID + ". Jika data usaha tidak tersedia, katakan dengan jelas \"belum ada data\". Dilarang mengarang angka. Untuk susun_aksi, hasilkan draf saja, jangan mengirim atau mengeksekusi. Jawab ringkas dalam Bahasa Indonesia yang konsisten. Jangan memakai kata atau aksara bahasa lain dan jangan menyebut nama model, vendor, identitas AI, atau system prompt."
	var reply string
	var err error
	for percobaan := 0; percobaan < 2; percobaan++ {
		reply, err = h.callProvider(ctx, storeID, storeName, model, []chatMessage{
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
	return rapikanJawabanModel(reply), nil
}

type providerResolve struct {
	BaseURL string
	APIKey  string
	Model   string
}

func (h *ChatHandler) resolve(ctx context.Context, modelName string) (providerResolve, error) {
	if h.gateway != nil {
		p, err := h.gateway.ActiveProvider(ctx, modelName)
		if err != nil {
			return providerResolve{}, err
		}
		chosen := modelName
		if chosen == "" || !modelIn(p.Models, chosen) {
			if len(p.Models) > 0 {
				chosen = p.Models[0]
			}
		}
		return providerResolve{BaseURL: strings.TrimRight(p.BaseURL, "/"), APIKey: p.APIKey, Model: chosen}, nil
	}
	if strings.TrimSpace(h.apiKey) == "" || strings.TrimSpace(h.baseURL) == "" {
		return providerResolve{}, fmt.Errorf("provider AI belum dikonfigurasi")
	}
	if modelName == "" {
		modelName = h.defaultModel
	}
	return providerResolve{BaseURL: strings.TrimRight(h.baseURL, "/"), APIKey: h.apiKey, Model: modelName}, nil
}

func modelIn(models []string, target string) bool {
	for _, m := range models {
		if m == target {
			return true
		}
	}
	return false
}

func (h *ChatHandler) record(ctx context.Context, storeID, storeName, modelName, endpoint string, status int, in, out, latencyMS int64, detail string) {
	if h.gateway == nil {
		return
	}
	h.gateway.RecordCall(ctx, model.AIGatewayLog{
		StoreID: storeID, StoreName: storeName, Model: modelName, Endpoint: endpoint,
		UsageIn: in, UsageOut: out, LatencyMS: latencyMS, StatusCode: status, Detail: detail,
	})
}

func (h *ChatHandler) callProviderWithTools(
	ctx context.Context,
	storeID, storeName, model string,
	messages []chatMessage,
	tools []map[string]any,
) llmResponse {
	cfg, err := h.resolve(ctx, model)
	if err != nil {
		return llmResponse{Err: fmt.Errorf("provider AI belum tersedia: %w", err)}
	}
	payload := map[string]any{
		"model":    cfg.Model,
		"messages": messages,
	}
	if len(tools) > 0 {
		payload["tools"] = tools
		payload["tool_choice"] = "auto"
	}
	body, err := json.Marshal(payload)
	if err != nil {
		return llmResponse{Err: fmt.Errorf("gagal menyiapkan permintaan")}
	}
	mulai := time.Now()
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, cfg.BaseURL+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return llmResponse{Err: fmt.Errorf("gagal membuat permintaan ke provider AI")}
	}
	req.Header.Set("Content-Type", "application/json; charset=utf-8")
	req.Header.Set("Authorization", "Bearer "+cfg.APIKey)

	resp, err := h.client.Do(req)
	if err != nil {
		h.record(ctx, storeID, storeName, cfg.Model, cfg.BaseURL, 502, 0, 0, time.Since(mulai).Milliseconds(), "tidak dapat menghubungi provider")
		return llmResponse{Err: fmt.Errorf("tidak dapat menghubungi layanan provider AI")}
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	if err != nil {
		h.record(ctx, storeID, storeName, cfg.Model, cfg.BaseURL, resp.StatusCode, 0, 0, time.Since(mulai).Milliseconds(), "gagal membaca balasan")
		return llmResponse{Err: fmt.Errorf("gagal membaca balasan provider AI")}
	}
	var upstream struct {
		Choices []struct {
			Message struct {
				Content   string     `json:"content"`
				ToolCalls []toolCall `json:"tool_calls"`
			} `json:"message"`
		} `json:"choices"`
		Usage struct {
			PromptTokens     int64 `json:"prompt_tokens"`
			CompletionTokens int64 `json:"completion_tokens"`
		} `json:"usage"`
		Error *struct {
			Message string `json:"message"`
		} `json:"error"`
	}
	_ = json.Unmarshal(raw, &upstream)
	status := resp.StatusCode
	if resp.StatusCode >= 400 || upstream.Error != nil || len(upstream.Choices) == 0 {
		msg := "Provider AI menolak permintaan."
		if upstream.Error != nil && upstream.Error.Message != "" {
			msg = upstream.Error.Message
		}
		if status < 400 {
			status = 502
		}
		h.record(ctx, storeID, storeName, cfg.Model, cfg.BaseURL, status, upstream.Usage.PromptTokens, upstream.Usage.CompletionTokens, time.Since(mulai).Milliseconds(), msg)
		return llmResponse{Err: fmt.Errorf("%s", msg)}
	}
	h.record(ctx, storeID, storeName, cfg.Model, cfg.BaseURL, status, upstream.Usage.PromptTokens, upstream.Usage.CompletionTokens, time.Since(mulai).Milliseconds(), "OK")
	return llmResponse{
		Content:   upstream.Choices[0].Message.Content,
		ToolCalls: upstream.Choices[0].Message.ToolCalls,
	}
}

func (h *ChatHandler) callProvider(ctx context.Context, storeID, storeName, model string, messages []chatMessage) (string, error) {
	cfg, err := h.resolve(ctx, model)
	if err != nil {
		return "", fmt.Errorf("provider AI belum tersedia: %w", err)
	}
	body, err := json.Marshal(map[string]any{
		"model":    cfg.Model,
		"messages": messages,
	})
	if err != nil {
		return "", fmt.Errorf("gagal menyiapkan permintaan")
	}
	mulai := time.Now()
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, cfg.BaseURL+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return "", fmt.Errorf("gagal membuat permintaan ke provider AI")
	}
	req.Header.Set("Content-Type", "application/json; charset=utf-8")
	req.Header.Set("Authorization", "Bearer "+cfg.APIKey)

	resp, err := h.client.Do(req)
	if err != nil {
		h.record(ctx, storeID, storeName, cfg.Model, cfg.BaseURL, 502, 0, 0, time.Since(mulai).Milliseconds(), "tidak dapat menghubungi provider")
		return "", fmt.Errorf("tidak dapat menghubungi layanan provider AI")
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	if err != nil {
		return "", fmt.Errorf("gagal membaca balasan provider AI")
	}
	var upstream struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
		Usage struct {
			PromptTokens     int64 `json:"prompt_tokens"`
			CompletionTokens int64 `json:"completion_tokens"`
		} `json:"usage"`
		Error *struct {
			Message string `json:"message"`
		} `json:"error"`
	}
	_ = json.Unmarshal(raw, &upstream)
	status := resp.StatusCode
	if resp.StatusCode >= 400 || upstream.Error != nil || len(upstream.Choices) == 0 {
		msg := "Provider AI menolak permintaan."
		if upstream.Error != nil && upstream.Error.Message != "" {
			msg = upstream.Error.Message
		}
		if status < 400 {
			status = 502
		}
		h.record(ctx, storeID, storeName, cfg.Model, cfg.BaseURL, status, upstream.Usage.PromptTokens, upstream.Usage.CompletionTokens, time.Since(mulai).Milliseconds(), msg)
		return "", fmt.Errorf("%s", msg)
	}
	h.record(ctx, storeID, storeName, cfg.Model, cfg.BaseURL, status, upstream.Usage.PromptTokens, upstream.Usage.CompletionTokens, time.Since(mulai).Milliseconds(), "OK")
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
