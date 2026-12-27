package datatools

import (
	"archive/zip"
	"encoding/csv"
	"encoding/xml"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"unicode/utf8"
)

type FormulaCell struct {
	Sheet   string `json:"sheet"`
	Cell    string `json:"cell"`
	Formula string `json:"formula"`
	Value   string `json:"value"`
}

type rawSheet struct {
	Name     string
	Rows     [][]string
	Formulas []FormulaCell
}

func (t *Toolbox) readWorkbook(storeID, file string) ([]rawSheet, map[string]any, error) {
	p, err := t.pathFor(storeID, file)
	if err != nil {
		return nil, nil, err
	}
	info, err := os.Stat(p)
	if err != nil {
		return nil, nil, fmt.Errorf("file tidak ditemukan: %s", file)
	}
	ext := strings.ToLower(filepath.Ext(file))
	meta := map[string]any{"file": file, "ext": ext, "size": info.Size()}
	switch ext {
	case ".csv", ".tsv", ".txt":
		raw, err := os.ReadFile(p)
		if err != nil {
			return nil, nil, err
		}
		enc := "UTF-8"
		if !utf8.Valid(raw) {
			enc = "non-UTF8"
		}
		meta["encoding"] = enc
		text := strings.TrimPrefix(string(raw), "\ufeff")
		delim := detectDelimiter(ext, text)
		meta["delimiter"] = string(delim)
		r := csv.NewReader(strings.NewReader(text))
		r.Comma = delim
		r.FieldsPerRecord = -1
		records, err := r.ReadAll()
		if err != nil {
			return nil, nil, fmt.Errorf("gagal membaca file: %w", err)
		}
		return []rawSheet{{Name: "Sheet1", Rows: records}}, meta, nil
	case ".xlsx", ".xlsm":
		sheets, err := readXLSX(p)
		if err != nil {
			return nil, nil, err
		}
		meta["encoding"] = "UTF-8"
		return sheets, meta, nil
	case ".ods":
		sheets, err := readODS(p)
		if err != nil {
			return nil, nil, err
		}
		return sheets, meta, nil
	case ".xls":
		return nil, nil, fmt.Errorf("format .xls biner belum didukung")
	default:
		return nil, nil, fmt.Errorf("format tidak didukung: %s", ext)
	}
}

func detectDelimiter(ext, text string) rune {
	if ext == ".tsv" {
		return '\t'
	}
	lines := strings.Split(text, "\n")
	if len(lines) > 10 {
		lines = lines[:10]
	}
	sample := strings.Join(lines, "\n")
	counts := map[rune]int{',': strings.Count(sample, ","), ';': strings.Count(sample, ";"), '	': strings.Count(sample, "	"), '|': strings.Count(sample, "|")}
	best := ','
	max := -1
	for _, d := range []rune{',', ';', '\t', '|'} {
		if counts[d] > max {
			max = counts[d]
			best = d
		}
	}
	return best
}

func (t *Toolbox) InspectFile(storeID, file string) (map[string]any, error) {
	sheets, meta, err := t.readWorkbook(storeID, file)
	if err != nil {
		return nil, err
	}
	list := []map[string]any{}
	total := 0
	for _, s := range sheets {
		list = append(list, map[string]any{"name": s.Name, "rows": len(s.Rows), "columns": maxColumns(s.Rows)})
		total += len(s.Rows)
	}
	meta["sheets"] = list
	meta["total_rows"] = total
	return meta, nil
}

func (t *Toolbox) DetectHeader(storeID, file string, sheet string) (map[string]any, error) {
	sheets, _, err := t.readWorkbook(storeID, file)
	if err != nil {
		return nil, err
	}
	target, err := pilihSheet(sheets, sheet)
	if err != nil {
		return nil, err
	}
	for r, row := range target.Rows {
		if r >= 20 {
			break
		}
		filled := 0
		seen := map[string]bool{}
		for _, cell := range row {
			c := strings.TrimSpace(cell)
			if c != "" && !seen[c] {
				filled++
				seen[c] = true
			}
		}
		if filled >= 2 {
			return map[string]any{
				"sheet":      target.Name,
				"header_row": r + 1,
				"headers":    trimRow(row),
				"rows_before": r,
			}, nil
		}
	}
	return map[string]any{"sheet": target.Name, "header_row": 1, "headers": trimRow(target.Rows[0])}, nil
}

func (t *Toolbox) PreviewSheet(storeID, file, sheet string, limit int) (map[string]any, error) {
	if limit <= 0 {
		limit = 4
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
	n := min(len(target.Rows)-hr-1, limit)
	rows := []map[string]string{}
	for i := 0; i < n; i++ {
		row := target.Rows[hr+1+i]
		m := map[string]string{}
		for c, h := range headers {
			if c < len(row) {
				m[h] = row[c]
			}
		}
		rows = append(rows, m)
	}
	return map[string]any{"file": file, "sheet": target.Name, "headers": headers, "preview": rows}, nil
}

func (t *Toolbox) ReadSheetRows(storeID, file, sheet string, offset, limit int) (map[string]any, error) {
	if offset < 0 {
		offset = 0
	}
	if limit <= 0 {
		limit = 20
	}
	if limit > 200 {
		limit = 200
	}
	sheets, _, err := t.readWorkbook(storeID, file)
	if err != nil {
		return nil, err
	}
	target, err := pilihSheet(sheets, sheet)
	if err != nil {
		return nil, err
	}
	headerRow, _ := t.DetectHeader(storeID, file, target.Name)
	hr := int(headerRow["header_row"].(int)) - 1
	headers := headerRow["headers"].([]string)
	data := target.Rows[hr+1:]
	if offset > len(data) {
		offset = len(data)
	}
	end := min(len(data), offset+limit)
	out := []map[string]string{}
	for _, row := range data[offset:end] {
		m := map[string]string{}
		for c, h := range headers {
			if c < len(row) {
				m[h] = row[c]
			}
		}
		out = append(out, m)
	}
	return map[string]any{"sheet": target.Name, "offset": offset, "limit": limit, "total": len(data), "rows": out}, nil
}

func (t *Toolbox) SearchData(storeID, file, query string) (map[string]any, error) {
	sheets, _, err := t.readWorkbook(storeID, file)
	if err != nil {
		return nil, err
	}
	q := strings.ToLower(strings.TrimSpace(query))
	matches := []map[string]any{}
	for _, s := range sheets {
		for r, row := range s.Rows {
			for c, cell := range row {
				if strings.Contains(strings.ToLower(cell), q) {
					matches = append(matches, map[string]any{
						"sheet": s.Name,
						"row":   r + 1,
						"col":   c + 1,
						"value": cell,
					})
					if len(matches) >= 200 {
						return map[string]any{"query": query, "matches": matches, "truncated": true}, nil
					}
				}
			}
		}
	}
	return map[string]any{"query": query, "matches": matches, "total": len(matches)}, nil
}

func (t *Toolbox) ReadFormulas(storeID, file, sheet string) (map[string]any, error) {
	if !strings.HasSuffix(strings.ToLower(file), ".xlsx") && !strings.HasSuffix(strings.ToLower(file), ".xlsm") {
		return nil, fmt.Errorf("read_formulas hanya untuk .xlsx/.xlsm")
	}
	sheets, _, err := t.readWorkbook(storeID, file)
	if err != nil {
		return nil, err
	}
	out := []FormulaCell{}
	for _, s := range sheets {
		if sheet != "" && !strings.EqualFold(s.Name, sheet) {
			continue
		}
		out = append(out, s.Formulas...)
	}
	return map[string]any{"file": file, "formulas": out, "total": len(out)}, nil
}

func pilihSheet(sheets []rawSheet, name string) (*rawSheet, error) {
	if len(sheets) == 0 {
		return nil, fmt.Errorf("tidak ada sheet")
	}
	if name == "" {
		return &sheets[0], nil
	}
	for i := range sheets {
		if strings.EqualFold(sheets[i].Name, name) {
			return &sheets[i], nil
		}
	}
	return nil, fmt.Errorf("sheet tidak ditemukan: %s", name)
}

func trimRow(row []string) []string {
	out := make([]string, len(row))
	for i, c := range row {
		out[i] = strings.TrimSpace(c)
	}
	return out
}

func maxColumns(rows [][]string) int {
	max := 0
	for _, r := range rows {
		if len(r) > max {
			max = len(r)
		}
	}
	return max
}

type xlsxWorkbook struct {
	Sheets []struct {
		Name string `xml:"name,attr"`
		Rid  string `xml:"http://schemas.openxmlformats.org/officeDocument/2006/relationships id,attr"`
	} `xml:"sheets>sheet"`
}

type xlsxRels struct {
	Items []struct {
		ID     string `xml:"Id,attr"`
		Target string `xml:"Target,attr"`
	} `xml:"Relationship"`
}

func readXLSX(path string) ([]rawSheet, error) {
	zr, err := zip.OpenReader(path)
	if err != nil {
		return nil, fmt.Errorf("gagal membuka xlsx: %w", err)
	}
	defer zr.Close()
	files := map[string]*zip.File{}
	for _, f := range zr.File {
		files[f.Name] = f
	}
	readXML := func(name string, v any) error {
		f, ok := files[name]
		if !ok {
			return fmt.Errorf("bagian %s tidak ditemukan", name)
		}
		rc, err := f.Open()
		if err != nil {
			return err
		}
		defer rc.Close()
		raw, err := io.ReadAll(rc)
		if err != nil {
			return err
		}
		return xml.Unmarshal(raw, v)
	}
	var wb xlsxWorkbook
	if err := readXML("xl/workbook.xml", &wb); err != nil {
		return nil, err
	}
	var rels xlsxRels
	_ = readXML("xl/_rels/workbook.xml.rels", &rels)
	relMap := map[string]string{}
	for _, r := range rels.Items {
		relMap[r.ID] = r.Target
	}
	shared := []string{}
	if _, ok := files["xl/sharedStrings.xml"]; ok {
		var ss struct {
			SI []struct {
				T string `xml:"t"`
				R []struct {
					T string `xml:"t"`
				} `xml:"r"`
			} `xml:"si"`
		}
		if err := readXML("xl/sharedStrings.xml", &ss); err == nil {
			for _, si := range ss.SI {
				text := si.T
				if text == "" {
					for _, r := range si.R {
						text += r.T
					}
				}
				shared = append(shared, text)
			}
		}
	}
	sheets := []rawSheet{}
	for _, sh := range wb.Sheets {
		target := relMap[sh.Rid]
		target = strings.TrimPrefix(target, "/")
		if !strings.HasPrefix(target, "xl/") {
			target = "xl/" + target
		}
		var ws struct {
			Rows []struct {
				Cells []struct {
					Ref    string `xml:"r,attr"`
					Type   string `xml:"t,attr"`
					Value  string `xml:"v"`
					Inline string `xml:"is>t"`
					F      string `xml:"f"`
				} `xml:"c"`
			} `xml:"sheetData>row"`
		}
		if err := readXML(target, &ws); err != nil {
			continue
		}
		sheet := rawSheet{Name: sh.Name}
		maxCol := 0
		for _, row := range ws.Rows {
			for _, cell := range row.Cells {
				col := colIndex(cell.Ref)
				if col > maxCol {
					maxCol = col
				}
			}
		}
		for ri, row := range ws.Rows {
			vals := make([]string, maxCol+1)
			for ci, cell := range row.Cells {
				idx := colIndex(cell.Ref)
				if idx < 0 {
					idx = ci
				}
				if idx >= len(vals) {
					vals = append(vals, make([]string, idx-len(vals)+1)...)
				}
				val := cell.Value
				if cell.Type == "s" {
					if n, err := strconv.Atoi(cell.Value); err == nil && n < len(shared) {
						val = shared[n]
					}
				} else if cell.Type == "inlineStr" {
					val = cell.Inline
				}
				vals[idx] = val
				if cell.F != "" {
					sheet.Formulas = append(sheet.Formulas, FormulaCell{
						Sheet:   sh.Name,
						Cell:    cell.Ref,
						Formula: cell.F,
						Value:   val,
					})
				}
			}
			sheet.Rows = append(sheet.Rows, trimRow(vals))
			_ = ri
		}
		sheets = append(sheets, sheet)
	}
	return sheets, nil
}

func colIndex(ref string) int {
	letters := ""
	for _, r := range ref {
		if r >= 'A' && r <= 'Z' {
			letters += string(r)
		} else {
			break
		}
	}
	if letters == "" {
		return 0
	}
	idx := 0
	for _, r := range letters {
		idx = idx*26 + int(r-'A'+1)
	}
	return idx - 1
}

func readODS(path string) ([]rawSheet, error) {
	zr, err := zip.OpenReader(path)
	if err != nil {
		return nil, fmt.Errorf("gagal membuka ods: %w", err)
	}
	defer zr.Close()
	var content *zip.File
	for _, f := range zr.File {
		if f.Name == "content.xml" {
			content = f
			break
		}
	}
	if content == nil {
		return nil, fmt.Errorf("content.xml tidak ditemukan")
	}
	rc, err := content.Open()
	if err != nil {
		return nil, err
	}
	defer rc.Close()
	dec := xml.NewDecoder(rc)
	sheets := []rawSheet{}
	var cur *rawSheet
	var row []string
	var cellText strings.Builder
	inCell := false
	for {
		tok, err := dec.Token()
		if err == io.EOF {
			break
		}
		if err != nil {
			return nil, err
		}
		switch t := tok.(type) {
		case xml.StartElement:
			switch t.Name.Local {
			case "table":
				sheets = append(sheets, rawSheet{})
				cur = &sheets[len(sheets)-1]
				cur.Name = attr(t, "name")
			case "table-row":
				row = []string{}
			case "table-cell":
				inCell = true
				cellText.Reset()
			case "p":
				if inCell && cellText.Len() > 0 {
					cellText.WriteString("\n")
				}
			}
		case xml.CharData:
			if inCell {
				cellText.WriteString(string(t))
			}
		case xml.EndElement:
			switch t.Name.Local {
			case "table-cell":
				inCell = false
				row = append(row, cellText.String())
			case "table-row":
				if cur != nil {
					cur.Rows = append(cur.Rows, row)
				}
			case "table":
				cur = nil
			}
		}
	}
	for i := range sheets {
		sheets[i].Rows = trimEmptyTrailing(sheets[i].Rows)
	}
	return sheets, nil
}

func attr(e xml.StartElement, name string) string {
	for _, a := range e.Attr {
		if a.Name.Local == name {
			return a.Value
		}
	}
	return ""
}

func trimEmptyTrailing(rows [][]string) [][]string {
	for len(rows) > 0 {
		last := rows[len(rows)-1]
		empty := true
		for _, c := range last {
			if strings.TrimSpace(c) != "" {
				empty = false
				break
			}
		}
		if !empty {
			break
		}
		rows = rows[:len(rows)-1]
	}
	return rows
}
