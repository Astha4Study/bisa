package datatools

import (
	"fmt"
	"net/url"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

const whatsAppMaxRows = 10

var templateToken = regexp.MustCompile(`\{([^{}]+)\}`)

// normalizeWhatsAppNumber menormalkan nomor Indonesia ke format 62xxxxxxxxxx
// yang dipakai tautan wa.me. Nomor yang tidak masuk akal ditolak.
func normalizeWhatsAppNumber(raw string) (string, bool) {
	s := strings.TrimSpace(raw)
	if s == "" {
		return "", false
	}
	var b strings.Builder
	for _, r := range s {
		if r >= '0' && r <= '9' {
			b.WriteRune(r)
		} else if r == '+' || r == ' ' || r == '-' || r == '(' || r == ')' || r == '.' {
			continue
		} else {
			return "", false
		}
	}
	digits := b.String()
	if digits == "" {
		return "", false
	}
	digits = strings.TrimPrefix(digits, "00")
	if strings.HasPrefix(digits, "620") {
		digits = "62" + digits[3:]
	}
	switch {
	case strings.HasPrefix(digits, "62"):
	case strings.HasPrefix(digits, "0"):
		digits = "62" + digits[1:]
	case strings.HasPrefix(digits, "8"):
		digits = "62" + digits
	default:
		return "", false
	}
	if len(digits) < 10 || len(digits) > 15 {
		return "", false
	}
	return digits, true
}

func findColumn(headers []string, explicit string, aliases ...string) int {
	trimmed := func(v string) string { return strings.ToLower(strings.TrimSpace(v)) }
	if strings.TrimSpace(explicit) != "" {
		for i, h := range headers {
			if trimmed(h) == trimmed(explicit) {
				return i
			}
		}
		return -1
	}
	for _, alias := range aliases {
		for i, h := range headers {
			if trimmed(h) == alias {
				return i
			}
		}
	}
	for _, alias := range aliases {
		if len(alias) < 3 {
			continue
		}
		for i, h := range headers {
			if strings.Contains(trimmed(h), alias) {
				return i
			}
		}
	}
	return -1
}

func fillTemplate(template string, name string, values map[string]string) string {
	out := templateToken.ReplaceAllStringFunc(template, func(token string) string {
		key := strings.ToLower(strings.TrimSpace(token[1 : len(token)-1]))
		// Dukung placeholder agregasi seperti {sum(Sisa Utang)} -> nilai kolom baris ini.
		if strings.HasPrefix(key, "sum(") && strings.HasSuffix(key, ")") {
			key = strings.TrimSpace(key[4 : len(key)-1])
		}
		if key == "nama" {
			return name
		}
		if v, ok := values[key]; ok {
			return v
		}
		if v, ok := values[strings.ReplaceAll(key, " ", "_")]; ok {
			return v
		}
		if v, ok := values[strings.ReplaceAll(key, "_", " ")]; ok {
			return v
		}
		return token
	})
	return strings.TrimSpace(out)
}

func whatsAppURL(number, message string) string {
	return "https://wa.me/" + number + "?text=" + url.QueryEscape(message)
}

func parseRupiah(s string) int64 {
	t := strings.TrimSpace(s)
	if t == "" {
		return 0
	}
	// Buang bagian desimal seperti ",00" di akhir.
	if i := strings.LastIndex(t, ","); i >= 0 && len(t)-i-1 > 0 && len(t)-i-1 <= 2 {
		frac := t[i+1:]
		allDigit := true
		for _, r := range frac {
			if r < '0' || r > '9' {
				allDigit = false
				break
			}
		}
		if allDigit {
			t = t[:i]
		}
	}
	var b strings.Builder
	for _, r := range t {
		if r >= '0' && r <= '9' {
			b.WriteRune(r)
		}
	}
	if b.Len() == 0 {
		return 0
	}
	n, err := strconv.ParseInt(b.String(), 10, 64)
	if err != nil {
		return 0
	}
	return n
}

// WhatsAppDrafts membaca data penerima dari file (CSV/XLSX/ODS), mencari nomor
// WhatsApp yang valid, lalu menyiapkan maksimal 10 draf tautan wa.me.
// Tidak ada pesan yang dikirim otomatis.
func (t *Toolbox) WhatsAppDrafts(
	storeID, file, sheet, phoneCol, nameCol, messageCol, template, filterCol, filterValue string,
	sortColumn, sortOrder string,
	limit int,
) (map[string]any, error) {
	if strings.TrimSpace(file) == "" {
		return nil, fmt.Errorf("file wajib diisi")
	}
	sheets, _, err := t.readWorkbook(storeID, file)
	if err != nil {
		return nil, err
	}
	target, err := pilihSheet(sheets, sheet)
	if err != nil {
		return nil, err
	}
	headerRow, err := t.DetectHeader(storeID, file, target.Name)
	if err != nil {
		return nil, err
	}
	hr := int(headerRow["header_row"].(int)) - 1
	headers := headerRow["headers"].([]string)
	var data [][]string
	if hr+1 < len(target.Rows) {
		data = target.Rows[hr+1:]
	}

	empty := func(status, message string, matched, missing int) map[string]any {
		return map[string]any{
			"status":         status,
			"message":        message,
			"file":           file,
			"total":          0,
			"total_amount":   int64(0),
			"shown":          0,
			"truncated":      false,
			"missing_number": missing,
			"matched":        matched,
			"rows":           []map[string]any{},
		}
	}

	phoneIdx := findColumn(headers, phoneCol,
		"no_wa", "nowa", "no wa", "nomor_wa", "nomor wa", "whatsapp", "wa",
		"no_hp", "no hp", "nomor_hp", "nomor hp", "hp", "telepon", "telp", "phone", "mobile", "kontak")
	if phoneIdx < 0 {
		if strings.TrimSpace(phoneCol) != "" {
			return empty("no_number", "Kolom nomor WhatsApp \""+phoneCol+"\" tidak ditemukan di "+file+". Kolom tersedia: "+strings.Join(headers, ", ")+".", 0, 0), nil
		}
		return empty("no_number", "Tidak ditemukan kolom nomor WhatsApp di "+file+". Tambahkan kolom nomor WA/HP (misalnya no_wa atau whatsapp) berisi nomor aktif seperti 0812xxxx atau +62812xxxx.", 0, 0), nil
	}
	nameIdx := findColumn(headers, nameCol,
		"nama", "pelanggan", "pemberi_utang", "pemberi utang", "debitur", "peminjam",
		"customer", "penerima", "recipient", "nama_pelanggan", "nama pelanggan")
	if strings.TrimSpace(nameCol) != "" && nameIdx < 0 {
		return nil, fmt.Errorf("kolom nama tidak ditemukan: %s", nameCol)
	}
	amountIdx := findColumn(headers, "",
		"sisa utang", "sisa_utang", "tagihan", "total_tagihan", "total tagihan",
		"jumlah_tagihan", "jumlah tagihan", "jumlah utang", "jumlah_utang",
		"total", "nilai", "amount")
	refIdx := findColumn(headers, "",
		"no_faktur", "no faktur", "nomor_faktur", "nomor faktur", "faktur",
		"invoice", "no_invoice", "no invoice", "kode_invoice", "referensi", "ref")
	msgIdx := -1
	if strings.TrimSpace(messageCol) != "" {
		msgIdx = findColumn(headers, messageCol)
		if msgIdx < 0 {
			return nil, fmt.Errorf("kolom pesan tidak ditemukan: %s", messageCol)
		}
	} else if strings.TrimSpace(template) == "" {
		msgIdx = findColumn(headers, "", "pesan", "message", "draft", "isi_pesan", "isi pesan")
	}
	filterIdx := -1
	if strings.TrimSpace(filterCol) != "" {
		filterIdx = findColumn(headers, filterCol)
		if filterIdx < 0 {
			return nil, fmt.Errorf("kolom filter tidak ditemukan: %s", filterCol)
		}
	}

	if limit <= 0 || limit > whatsAppMaxRows {
		limit = whatsAppMaxRows
	}
	if strings.TrimSpace(template) == "" && msgIdx < 0 {
		headerList := strings.ToLower(strings.ReplaceAll(strings.Join(headers, " "), "_", " "))
		findHeader := func(sub string) string {
			for _, h := range headers {
				if strings.Contains(strings.ToLower(h), sub) {
					return h
				}
			}
			return ""
		}
		switch {
		case strings.Contains(headerList, "sisa utang"):
			lines := []string{"Halo {nama}, izin mengingatkan utang Anda yang belum lunas."}
			if h := findHeader("jumlah utang"); h != "" {
				lines = append(lines, "Jumlah utang: Rp{"+h+"}")
			}
			if h := findHeader("total dibayar"); h != "" {
				lines = append(lines, "Sudah dibayar: Rp{"+h+"}")
			}
			if h := findHeader("sisa utang"); h != "" {
				lines = append(lines, "Sisa utang: Rp{"+h+"}")
			}
			if h := findHeader("status"); h != "" {
				lines = append(lines, "Status: {"+h+"}")
			}
			lines = append(lines, "Silakan lakukan pembayaran dan kirim bukti via WhatsApp ini. Terima kasih.")
			template = strings.Join(lines, "\n")
		case strings.Contains(headerList, "tagihan"):
			template = "Halo {nama}, izin mengingatkan tagihan Anda sebesar Rp{tagihan} yang belum dibayar. Terima kasih."
		case strings.Contains(headerList, "utang") || strings.Contains(headerList, "piutang"):
			template = "Halo {nama}, izin mengingatkan utang Anda yang belum lunas. Terima kasih."
		default:
			template = "Halo {nama}, ada informasi penting untuk Anda. Terima kasih."
		}
	}

	type kandidat struct {
		row    []string
		item   map[string]any
		amount int64
	}
	cellOf := func(row []string, idx int) string {
		if idx < 0 || idx >= len(row) {
			return ""
		}
		return strings.TrimSpace(row[idx])
	}
	sortIdx := -1
	if strings.TrimSpace(sortColumn) != "" {
		sortIdx = findColumn(headers, sortColumn)
	}
	if sortIdx < 0 {
		sortIdx = amountIdx
	}
	kandidatList := make([]kandidat, 0, len(data))
	matched := 0
	missing := 0
	for _, row := range data {
		cell := func(idx int) string { return cellOf(row, idx) }
		if filterIdx >= 0 && !strings.EqualFold(cell(filterIdx), strings.TrimSpace(filterValue)) {
			continue
		}
		// Baris kosong total dilewati.
		anyValue := false
		for _, c := range row {
			if strings.TrimSpace(c) != "" {
				anyValue = true
				break
			}
		}
		if !anyValue {
			continue
		}
		matched++
		number, ok := normalizeWhatsAppNumber(cell(phoneIdx))
		if !ok {
			missing++
			continue
		}
		name := cell(nameIdx)
		if name == "" {
			name = "Pelanggan"
		}
		values := make(map[string]string, len(headers))
		for i, h := range headers {
			values[strings.ToLower(strings.TrimSpace(h))] = cell(i)
		}
		message := cell(msgIdx)
		if message == "" {
			message = fillTemplate(template, name, values)
		}
		itemAmount := int64(0)
		if amountIdx >= 0 {
			itemAmount = parseRupiah(cell(amountIdx))
		}
		item := map[string]any{
			"nama":          name,
			"nomor":         number,
			"nomor_display": "+" + number,
			"pesan":         message,
			"url":           whatsAppURL(number, message),
		}
		if itemAmount > 0 {
			item["amount"] = itemAmount
		}
		if refIdx >= 0 {
			if ref := cell(refIdx); ref != "" {
				item["referensi"] = ref
			}
		}
		amount := int64(0)
		if amountIdx >= 0 {
			amount = parseRupiah(cell(amountIdx))
		}
		kandidatList = append(kandidatList, kandidat{row: row, item: item, amount: amount})
	}
	urut := strings.ToLower(strings.TrimSpace(sortOrder))
	if urut == "asc" || urut == "desc" {
		sort.SliceStable(kandidatList, func(i, j int) bool {
			a := parseRupiah(cellOf(kandidatList[i].row, sortIdx))
			b := parseRupiah(cellOf(kandidatList[j].row, sortIdx))
			if urut == "asc" {
				return a < b
			}
			return a > b
		})
	}
	totalValid := len(kandidatList)
	if len(kandidatList) > limit {
		kandidatList = kandidatList[:limit]
	}
	rows := make([]map[string]any, 0, len(kandidatList))
	var totalAmount int64
	for _, k := range kandidatList {
		rows = append(rows, k.item)
		totalAmount += k.amount
	}

	if matched == 0 {
		return empty("no_rows", "Tidak ada baris data yang cocok di "+file+" untuk filter yang diminta.", 0, 0), nil
	}
	if totalValid == 0 {
		msg := fmt.Sprintf("Tidak ada nomor WhatsApp yang valid dari %d baris di %s. Pastikan kolom nomor berisi nomor aktif (contoh 0812xxxx atau +62812xxxx).", matched, file)
		res := empty("no_number", msg, matched, missing)
		res["total"] = 0
		return res, nil
	}
	truncated := totalValid > len(rows)
	totalDipakai := totalValid
	if urut == "asc" || urut == "desc" {
		totalDipakai = len(rows)
	}
	message := fmt.Sprintf("%d penerima siap dihubungi via WhatsApp.", len(rows))
	if truncated {
		message = fmt.Sprintf("%d dari %d penerima ditampilkan (maksimal %d baris), %d baris tanpa nomor valid dilewati.", len(rows), totalValid, whatsAppMaxRows, missing)
	} else if missing > 0 {
		message = fmt.Sprintf("%d penerima siap dihubungi via WhatsApp, %d baris tanpa nomor valid dilewati.", len(rows), missing)
	}
	return map[string]any{
		"status":         "ok",
		"message":        message,
		"file":           file,
		"total":          totalDipakai,
		"total_amount":   totalAmount,
		"matched":        matched,
		"shown":          len(rows),
		"truncated":      truncated,
		"missing_number": missing,
		"rows":           rows,
	}, nil
}
