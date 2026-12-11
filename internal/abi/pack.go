package abi

import (
	"bytes"
	"compress/flate"
	"encoding/binary"
	"io"
	"strings"
)

// This file packs the tables of a language into one compressed string, and
// unpacks them. The Go backend writes the string into parser.go of a grammar
// package, and the function Language of the package unpacks it once (D154).
// It ports no upstream file.
//
// The string is the length of the unpacked bytes as a uvarint, and then the
// unpacked bytes, compressed with compress/flate. The unpacked bytes hold the
// tables in the order of Pack. A table starts with its number of entries as
// a uvarint, and each number in an entry is in little-endian order. The
// dense parse table is the bytes of its Uint16Table, so Unpack copies them
// once and does not read each value.

// Pack returns the tables of l and the lex tables main and keyword as one
// compressed string, which Language.Unpack reads. keyword is nil when the
// language has no keyword lex function. Pack reads the tables that are not
// the names or the metadata of the symbols and the fields.
func Pack(l *Language, main, keyword *LexTable) string {
	var w packWriter
	w.count(l.ParseTable.Len())
	w.b = append(w.b, l.ParseTable...)
	w.uint16s(l.SmallParseTable)
	w.count(len(l.SmallParseTableMap))
	for _, v := range l.SmallParseTableMap {
		w.u32(v)
	}
	w.parseActions(l.ParseActions)
	w.mapSlices(l.FieldMapSlices)
	w.count(len(l.FieldMapEntries))
	for _, e := range l.FieldMapEntries {
		w.u16(e.FieldID)
		w.u8(e.ChildIndex)
		w.flag(e.Inherited)
	}
	w.uint16s(l.PublicSymbolMap)
	w.uint16s(l.AliasMap)
	w.uint16s(l.AliasSequences)
	w.count(len(l.LexModes))
	for _, m := range l.LexModes {
		w.u16(m.LexState)
		w.u16(m.ExternalLexState)
		w.u16(m.ReservedWordSetID)
	}
	w.uint16s(l.PrimaryStateIDs)
	w.uint16s(l.ReservedWords)
	w.uint16s(l.SupertypeSymbols)
	w.mapSlices(l.SupertypeMapSlices)
	w.uint16s(l.SupertypeMapEntries)
	w.count(len(l.ExternalScanner.States))
	for _, b := range l.ExternalScanner.States {
		w.flag(b)
	}
	w.uint16s(l.ExternalScanner.SymbolMap)
	w.lexTable(main)
	w.lexTable(keyword)

	var out bytes.Buffer
	out.Write(binary.AppendUvarint(nil, uint64(len(w.b))))
	fw, err := flate.NewWriter(&out, flate.BestCompression)
	if err != nil {
		// the level is valid
		panic("abi: packing the tables: " + err.Error())
	}
	// a bytes.Buffer never fails to write
	_, _ = fw.Write(w.b)
	_ = fw.Close()
	return out.String()
}

// packWriter appends the entries of the tables to b.
type packWriter struct {
	b []byte
}

func (w *packWriter) u8(v uint8) {
	w.b = append(w.b, v)
}

func (w *packWriter) flag(v bool) {
	if v {
		w.u8(1)
	} else {
		w.u8(0)
	}
}

func (w *packWriter) u16(v uint16) {
	w.b = binary.LittleEndian.AppendUint16(w.b, v)
}

func (w *packWriter) u32(v uint32) {
	w.b = binary.LittleEndian.AppendUint32(w.b, v)
}

func (w *packWriter) count(n int) {
	w.b = binary.AppendUvarint(w.b, uint64(n))
}

func (w *packWriter) uint16s(v []uint16) {
	w.count(len(v))
	for _, x := range v {
		w.u16(x)
	}
}

func (w *packWriter) mapSlices(v []MapSlice) {
	w.count(len(v))
	for _, s := range v {
		w.u16(s.Index)
		w.u16(s.Length)
	}
}

// parseActions writes the parse actions. Each group is its header, the
// number of actions and whether they are reusable, and then its actions.
func (w *packWriter) parseActions(v []ParseActionEntry) {
	w.count(len(v))
	for i := 0; i < len(v); {
		h := v[i].Entry
		w.u8(h.Count)
		w.flag(h.Reusable)
		for _, e := range v[i+1 : i+1+int(h.Count)] {
			a := e.Action
			w.u8(uint8(a.Type))
			switch a.Type {
			case ParseActionTypeShift:
				w.u16(a.Shift.State)
				w.flag(a.Shift.Extra)
				w.flag(a.Shift.Repetition)
			case ParseActionTypeReduce:
				w.u8(a.Reduce.ChildCount)
				w.u16(a.Reduce.Symbol)
				w.u16(uint16(a.Reduce.DynamicPrecedence))
				w.u16(a.Reduce.ProductionID)
			}
		}
		i += 1 + int(h.Count)
	}
}

// lexTable writes a lex table, or a table of no states for nil.
func (w *packWriter) lexTable(t *LexTable) {
	if t == nil {
		w.count(0)
		w.count(0)
		return
	}
	w.count(len(t.States))
	for _, s := range t.States {
		w.u32(s.Start)
		w.u32(s.Count)
		w.u16(s.Accept)
		w.u16(s.EOFState)
		w.u8(lexStateFlags(s))
	}
	w.count(len(t.Ranges))
	for _, r := range t.Ranges {
		w.u32(uint32(r.Lo))
		w.u32(uint32(r.Hi))
		w.u16(r.State)
		w.flag(r.Skip)
	}
}

// The flags of a packed lex state.
const (
	flagHasAccept = 1 << iota
	flagHasEOF
	flagEOFSkip
)

// lexStateFlags returns the flags of a lex state.
func lexStateFlags(s LexState) uint8 {
	var f uint8
	if s.HasAccept {
		f |= flagHasAccept
	}
	if s.HasEOF {
		f |= flagHasEOF
	}
	if s.EOFSkip {
		f |= flagEOFSkip
	}
	return f
}

// Unpack reads the tables that Pack wrote into l, and sets LexFn and
// KeywordLexFn to the lex functions of the lex tables. It sets the states
// and the symbol map of l.ExternalScanner, and it keeps its Create.
//
// The Go backend writes the string, so Unpack panics when it is not valid.
func (l *Language) Unpack(packed string) {
	main, keyword := l.unpack(packed)
	l.LexFn = main.Lex
	if keyword != nil {
		l.KeywordLexFn = keyword.Lex
	}
}

// unpack reads the tables that Pack wrote into l, and returns the lex
// tables. keyword is nil when the language has no keyword lex table.
func (l *Language) unpack(packed string) (main, keyword *LexTable) {
	size, hdr := binary.Uvarint([]byte(packed[:min(len(packed), binary.MaxVarintLen64)]))
	if hdr <= 0 {
		panic("abi: unpacking the tables: the length is not valid")
	}
	b := make([]byte, size)
	if _, err := io.ReadFull(flate.NewReader(strings.NewReader(packed[hdr:])), b); err != nil {
		panic("abi: unpacking the tables: " + err.Error())
	}
	r := packReader{b: b}
	values := r.count()
	l.ParseTable = Uint16Table(r.next(2 * values))
	l.SmallParseTable = r.uint16s()
	if n := r.count(); n > 0 {
		l.SmallParseTableMap = make([]uint32, n)
		for i := range l.SmallParseTableMap {
			l.SmallParseTableMap[i] = r.u32()
		}
	}
	l.ParseActions = r.parseActions()
	l.FieldMapSlices = r.mapSlices()
	if n := r.count(); n > 0 {
		l.FieldMapEntries = make([]FieldMapEntry, n)
		for i := range l.FieldMapEntries {
			l.FieldMapEntries[i] = FieldMapEntry{FieldID: r.u16(), ChildIndex: r.u8(), Inherited: r.flag()}
		}
	}
	l.PublicSymbolMap = r.uint16s()
	l.AliasMap = r.uint16s()
	l.AliasSequences = r.uint16s()
	if n := r.count(); n > 0 {
		l.LexModes = make([]LexerMode, n)
		for i := range l.LexModes {
			l.LexModes[i] = LexerMode{LexState: r.u16(), ExternalLexState: r.u16(), ReservedWordSetID: r.u16()}
		}
	}
	l.PrimaryStateIDs = r.uint16s()
	l.ReservedWords = r.uint16s()
	l.SupertypeSymbols = r.uint16s()
	l.SupertypeMapSlices = r.mapSlices()
	l.SupertypeMapEntries = r.uint16s()
	if n := r.count(); n > 0 {
		l.ExternalScanner.States = make([]bool, n)
		for i := range l.ExternalScanner.States {
			l.ExternalScanner.States[i] = r.flag()
		}
	}
	l.ExternalScanner.SymbolMap = r.uint16s()
	main = r.lexTable()
	keyword = r.lexTable()
	if main == nil {
		panic("abi: unpacking the tables: the main lex table has no states")
	}
	if len(r.b) != 0 {
		panic("abi: unpacking the tables: the tables end before the bytes")
	}
	return main, keyword
}

// packReader reads the entries of the tables from b.
type packReader struct {
	b []byte
}

// next returns the next n bytes.
func (r *packReader) next(n int) []byte {
	if n > len(r.b) {
		panic("abi: unpacking the tables: the bytes end before the tables")
	}
	v := r.b[:n]
	r.b = r.b[n:]
	return v
}

func (r *packReader) u8() uint8 {
	return r.next(1)[0]
}

func (r *packReader) flag() bool {
	return r.u8() != 0
}

func (r *packReader) u16() uint16 {
	return binary.LittleEndian.Uint16(r.next(2))
}

func (r *packReader) u32() uint32 {
	return binary.LittleEndian.Uint32(r.next(4))
}

func (r *packReader) count() int {
	v, n := binary.Uvarint(r.b)
	if n <= 0 || v > uint64(len(r.b)) {
		panic("abi: unpacking the tables: a count is not valid")
	}
	r.b = r.b[n:]
	return int(v)
}

// uint16s reads a table of uint16 values, or nil for a table of none.
func (r *packReader) uint16s() []uint16 {
	n := r.count()
	if n == 0 {
		return nil
	}
	b := r.next(2 * n)
	v := make([]uint16, n)
	for i := range v {
		v[i] = binary.LittleEndian.Uint16(b[2*i:])
	}
	return v
}

func (r *packReader) mapSlices() []MapSlice {
	n := r.count()
	if n == 0 {
		return nil
	}
	v := make([]MapSlice, n)
	for i := range v {
		v[i] = MapSlice{Index: r.u16(), Length: r.u16()}
	}
	return v
}

func (r *packReader) parseActions() []ParseActionEntry {
	n := r.count()
	if n == 0 {
		return nil
	}
	v := make([]ParseActionEntry, n)
	for i := 0; i < n; {
		h := EntryHeader{Count: r.u8(), Reusable: r.flag()}
		if i+1+int(h.Count) > n {
			panic("abi: unpacking the tables: a group of parse actions is too long")
		}
		v[i].Entry = h
		for k := range int(h.Count) {
			a := &v[i+1+k].Action
			a.Type = ParseActionType(r.u8())
			switch a.Type {
			case ParseActionTypeShift:
				a.Shift = ShiftAction{State: r.u16(), Extra: r.flag(), Repetition: r.flag()}
			case ParseActionTypeReduce:
				a.Reduce = ReduceAction{ChildCount: r.u8(), Symbol: r.u16(), DynamicPrecedence: int16(r.u16()), ProductionID: r.u16()}
			}
		}
		i += 1 + int(h.Count)
	}
	return v
}

// lexTable reads a lex table, or nil for a table of no states.
func (r *packReader) lexTable() *LexTable {
	n := r.count()
	t := &LexTable{}
	if n > 0 {
		t.States = make([]LexState, n)
		for i := range t.States {
			s := &t.States[i]
			s.Start = r.u32()
			s.Count = r.u32()
			s.Accept = r.u16()
			s.EOFState = r.u16()
			f := r.u8()
			s.HasAccept = f&flagHasAccept != 0
			s.HasEOF = f&flagHasEOF != 0
			s.EOFSkip = f&flagEOFSkip != 0
		}
	}
	if n := r.count(); n > 0 {
		t.Ranges = make([]LexRange, n)
		for i := range t.Ranges {
			t.Ranges[i] = LexRange{Lo: int32(r.u32()), Hi: int32(r.u32()), State: r.u16(), Skip: r.flag()}
		}
	}
	if t.States == nil {
		return nil
	}
	return t
}
