package handler

func dataToolDefinitions() []map[string]any {
	str := func(desc string) map[string]any { return map[string]any{"type": "string", "description": desc} }
	fileParam := str("Nama file di folder sumber, misalnya penjualan.csv atau penjualan_toko.xlsx")
	num := func(desc string) map[string]any { return map[string]any{"type": "number", "description": desc} }
	return []map[string]any{
		{"type": "function", "function": map[string]any{"name": "list_files", "description": "Menampilkan daftar file di folder sumber. Panggil sekali di awal jika nama file belum diketahui. Setelah itu langsung pakai tool data yang sesuai.", "parameters": map[string]any{"type": "object", "properties": map[string]any{}}}},
		{"type": "function", "function": map[string]any{"name": "inspect_file", "description": "Membaca jenis file, ukuran, jumlah sheet, dan jumlah baris. Panggil HANYA jika struktur file belum diketahui. Jangan panggil jika nama file sudah jelas dan akan langsung dianalisis dengan aggregate_data/preview_rows.", "parameters": map[string]any{"type": "object", "properties": map[string]any{"file": fileParam}, "required": []string{"file"}}}},
		{"type": "function", "function": map[string]any{"name": "detect_header", "description": "Mencari baris header jika di atasnya ada judul atau baris kosong. Panggil hanya bila header belum jelas.", "parameters": map[string]any{"type": "object", "properties": map[string]any{"file": fileParam, "sheet": str("Nama sheet opsional")}, "required": []string{"file"}}}},
		{"type": "function", "function": map[string]any{"name": "preview_rows", "description": "Membaca beberapa baris teratas untuk melihat nama kolom. Panggil sekali saja jika nama kolom belum diketahui; setelah itu langsung analisis dengan aggregate_data.", "parameters": map[string]any{"type": "object", "properties": map[string]any{"file": fileParam, "sheet": str("Nama sheet opsional"), "limit": num("Jumlah baris, default 4")}, "required": []string{"file"}}}},
		{"type": "function", "function": map[string]any{"name": "read_rows", "description": "Membaca baris per halaman dengan offset dan limit untuk data yang sudah diketahui strukturnya.", "parameters": map[string]any{"type": "object", "properties": map[string]any{"file": fileParam, "sheet": str("Nama sheet opsional"), "offset": num("Offset baris"), "limit": num("Jumlah baris")}, "required": []string{"file"}}}},
		{"type": "function", "function": map[string]any{"name": "profile_data", "description": "Meringkas tipe kolom, nilai kosong, nilai unik, min, dan max. Panggil hanya jika perlu memahami karakter data, bukan untuk ranking.", "parameters": map[string]any{"type": "object", "properties": map[string]any{"file": fileParam}, "required": []string{"file"}}}},
		{"type": "function", "function": map[string]any{"name": "filter_rows", "description": "Menyaring baris berdasarkan nilai kolom tertentu.", "parameters": map[string]any{"type": "object", "properties": map[string]any{"file": fileParam, "column": str("Nama kolom"), "value": str("Nilai yang dicari")}, "required": []string{"file", "column", "value"}}}},
		{"type": "function", "function": map[string]any{"name": "aggregate_data", "description": "Menghitung agregasi berkelompok: sum/avg/min/max/count/count_distinct/median. WAJIB dipakai untuk pertanyaan terbanyak, terbesar, tertinggi, terlaris, atau ranking. Contoh 'penjualan paling banyak di hari apa': panggil LANGSUNG aggregate_data dengan file=penjualan.csv, group_by=tanggal, column=total, op=sum, order=desc, limit=5. Jangan inspect_file/preview_rows dulu bila nama file dan kolom sudah jelas.", "parameters": map[string]any{"type": "object", "properties": map[string]any{"file": fileParam, "group_by": str("Kolom pengelompokan, misalnya tanggal atau hari"), "column": str("Kolom nilai yang dijumlahkan, misalnya total atau qty"), "op": str("sum/avg/min/max/count/count_distinct/median/stddev/share"), "order": str("asc atau desc"), "limit": map[string]any{"type": "number", "description": "Batasi jumlah grup teratas, misalnya 5"}}, "required": []string{"file", "column", "op"}}}},
		{"type": "function", "function": map[string]any{"name": "join_tables", "description": "Menggabungkan dua tabel lewat kolom kunci yang sama.", "parameters": map[string]any{"type": "object", "properties": map[string]any{"file_a": fileParam, "file_b": fileParam, "key_a": str("Kolom kunci A"), "key_b": str("Kolom kunci B")}, "required": []string{"file_a", "file_b", "key_a", "key_b"}}}},
		{"type": "function", "function": map[string]any{"name": "check_low_stock", "description": "Mencari produk dengan stok di bawah stok minimum.", "parameters": map[string]any{"type": "object", "properties": map[string]any{"file": fileParam, "stock_column": str("Kolom stok saat ini"), "min_column": str("Kolom stok minimum")}, "required": []string{"file", "stock_column", "min_column"}}}},
		{"type": "function", "function": map[string]any{"name": "list_receivables", "description": "Menampilkan piutang belum lunas dan hari terlambat.", "parameters": map[string]any{"type": "object", "properties": map[string]any{"file": fileParam, "due_column": str("Kolom jatuh tempo"), "amount_column": str("Kolom jumlah"), "paid_column": str("Kolom status")}, "required": []string{"file", "due_column", "amount_column"}}}},
		{"type": "function", "function": map[string]any{"name": "search_data", "description": "Mencari kata atau nilai di semua kolom dan sheet.", "parameters": map[string]any{"type": "object", "properties": map[string]any{"file": fileParam, "query": str("Kata yang dicari")}, "required": []string{"file", "query"}}}},
		{"type": "function", "function": map[string]any{
			"name":        "whatsapp_drafts",
			"description": "Menyiapkan draf pesan WhatsApp dari data pelanggan yang memiliki nomor WA/HP. WAJIB dipanggil saat pengguna meminta kirim, broadcast, atau pengingat WhatsApp. Membaca file CSV/XLSX/ODS, mencari kolom nomor otomatis, dan mengembalikan maksimal 10 baris berisi nama, nomor 62xxxx, pesan, dan tautan wa.me. Jika tidak ada nomor valid, tool mengembalikan status no_number; sampaikan apa adanya ke pengguna tanpa mengarang nomor.",
			"parameters": map[string]any{
				"type": "object",
				"properties": map[string]any{
					"file":          fileParam,
					"nomor_column":  str("Nama kolom nomor WA/HP opsional; dideteksi otomatis bila kosong"),
					"nama_column":   str("Nama kolom nama penerima opsional; dideteksi otomatis bila kosong"),
					"pesan_column":  str("Nama kolom yang berisi isi pesan opsional"),
					"template":      str("Template pesan, placeholder {nama} dan {nama_kolom}, mis. Halo {nama}, tagihan {tagihan} belum dibayar."),
					"filter_column": str("Nama kolom untuk menyaring baris, mis. status"),
					"filter_value":  str("Nilai filter yang dicocokkan, mis. belum"),
					"sort_column":   str("Nama kolom untuk mengurutkan baris, mis. sisa_utang"),
					"sort_order":    str("Arah urutan: desc (terbesar dulu) atau asc"),
					"limit":         num("Jumlah penerima, default 10, maksimal 10"),
					"sheet":         str("Nama sheet opsional untuk Excel/ODS"),
				},
				"required": []string{"file"},
			},
		}},
	}
}
