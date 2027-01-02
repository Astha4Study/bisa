package handler

import (
	"regexp"
	"strings"
)

var (
	polaIdentitasKurung  = regexp.MustCompile(`(?i)\((?:saya|aku)[^)\n]{0,220}(?:model|llm|language model|berbicara|siap membantu|chatbot|asisten ai)[^)\n]*\)`)
	polaIdentitasKalimat = regexp.MustCompile(`(?i)\b(?:saya|aku)\s*,?\s*(?:adalah\s+)?(?:sebuah\s+)?(?:model\s+)?(?:ministral|mistral|llama|qwen|gemma|gpt|chatgpt|claude|deepseek|phi|falcon|grok|kimi|glm|yi|sonnet|opus|haiku|\d+(?:\.\d+)?\s?b)\b[^.!?\n]*[.!?]?`)
	polaAksaraAsing      = regexp.MustCompile(`[\p{Cyrillic}\p{Greek}\p{Arabic}\p{Hebrew}\p{Devanagari}\p{Thai}\p{Han}\p{Hiragana}\p{Katakana}\p{Hangul}]+`)
	polaKataBocor        = regexp.MustCompile(`(?i)\b(?:hrvatska|hrvatski)\b`)
	polaKomaGanda        = regexp.MustCompile(`(?:,\s*){2,}`)
	polaTandaCampur      = regexp.MustCompile(`[,;:]\s*([.!?])`)
	polaSpasiGanda       = regexp.MustCompile(`[ \t]{2,}`)
	polaSpasiTanda       = regexp.MustCompile(`\s+([,.;:!?])`)
	polaKurungKosong     = regexp.MustCompile(`\(\s*\)`)
	polaTandaAwal        = regexp.MustCompile(`^[\s,.;:!?]+`)
	polaSpasiBaris       = regexp.MustCompile(`[ \t]+\n`)
	polaSebutFile        = regexp.MustCompile(`(?:^|[\s(])\/([A-Za-z0-9_][A-Za-z0-9_.\-]*\.[A-Za-z0-9]{1,8})`)
)

// rapikanJawabanModel membuang kebocoran identitas model dan aksara asing
// yang kadang muncul dari model kecil, tanpa mengubah isi jawaban Indonesia.
func rapikanJawabanModel(teks string) string {
	hasil := strings.TrimSpace(teks)
	if hasil == "" {
		return hasil
	}
	hasil = polaIdentitasKurung.ReplaceAllString(hasil, "")
	hasil = polaIdentitasKalimat.ReplaceAllString(hasil, "")
	hasil = polaAksaraAsing.ReplaceAllString(hasil, "")
	hasil = polaKataBocor.ReplaceAllString(hasil, "")
	hasil = polaKurungKosong.ReplaceAllString(hasil, "")
	hasil = polaKomaGanda.ReplaceAllString(hasil, ", ")
	hasil = polaTandaCampur.ReplaceAllString(hasil, "$1")
	hasil = polaSpasiTanda.ReplaceAllString(hasil, "$1")
	hasil = polaSpasiGanda.ReplaceAllString(hasil, " ")
	hasil = strings.TrimSpace(hasil)
	hasil = polaTandaAwal.ReplaceAllString(hasil, "")
	hasil = strings.TrimSpace(hasil)
	// Bersihkan spasi sebelum baris baru tanpa menghapus struktur paragraf.
	hasil = polaSpasiBaris.ReplaceAllString(hasil, "\n")
	if hasil == "" {
		return "Maaf, saya belum bisa menjawab dengan benar. Silakan ulangi pertanyaan Anda."
	}
	return hasil
}

func karakterNama(b byte) bool {
	return (b >= 'a' && b <= 'z') || (b >= 'A' && b <= 'Z') ||
		(b >= '0' && b <= '9') || b == '_' || b == '-' || b == '.'
}

// fileDisebut membaca referensi /namafile di pesan pengguna dan mencocokkannya
// dengan daftar file sumber yang benar-benar tersedia.
func fileDisebut(pesan string, tersedia []string) (ada, hilang []string) {
	if !strings.Contains(pesan, "/") {
		return nil, nil
	}
	pesanKecil := strings.ToLower(pesan)
	terpakai := map[string]bool{}
	tambahAda := func(nama string) {
		kunci := strings.ToLower(nama)
		if kunci == "" || terpakai[kunci] {
			return
		}
		terpakai[kunci] = true
		ada = append(ada, nama)
	}
	for _, nama := range tersedia {
		if nama == "" {
			continue
		}
		cari := "/" + strings.ToLower(nama)
		for mulai := 0; mulai < len(pesanKecil); {
			idx := strings.Index(pesanKecil[mulai:], cari)
			if idx < 0 {
				break
			}
			pos := mulai + idx
			akhir := pos + len(cari)
			if akhir >= len(pesanKecil) || !karakterNama(pesanKecil[akhir]) {
				tambahAda(nama)
				break
			}
			mulai = pos + 1
		}
	}
	for _, m := range polaSebutFile.FindAllStringSubmatch(pesan, -1) {
		if len(m) < 2 {
			continue
		}
		nama := m[1]
		kunci := strings.ToLower(nama)
		if terpakai[kunci] {
			continue
		}
		cocok := false
		for _, tersediaNama := range tersedia {
			if strings.ToLower(tersediaNama) == kunci {
				tambahAda(tersediaNama)
				cocok = true
				break
			}
		}
		if !cocok {
			terpakai[kunci] = true
			hilang = append(hilang, nama)
		}
	}
	return ada, hilang
}
