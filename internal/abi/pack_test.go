package abi

import (
	"reflect"
	"testing"
)

// packedTables returns a language with a value in each table that Pack
// reads, and its two lex tables.
func packedTables() (*Language, *LexTable, *LexTable) {
	l := &Language{
		ParseTable:         NewUint16Table([]uint16{0, 1, 0xffff, 7}),
		SmallParseTable:    []uint16{1, 5, 1, 3},
		SmallParseTableMap: []uint32{0, 1 << 20},
		ParseActions: []ParseActionEntry{
			{},
			{Entry: EntryHeader{Count: 4, Reusable: true}},
			{Action: ParseAction{Type: ParseActionTypeShift, Shift: ShiftAction{State: 300, Extra: true, Repetition: true}}},
			{Action: ParseAction{Type: ParseActionTypeReduce, Reduce: ReduceAction{ChildCount: 3, Symbol: 9, DynamicPrecedence: -2, ProductionID: 4}}},
			{Action: ParseAction{Type: ParseActionTypeAccept}},
			{Action: ParseAction{Type: ParseActionTypeRecover}},
		},
		FieldMapSlices:      []MapSlice{{}, {Index: 1, Length: 2}},
		FieldMapEntries:     []FieldMapEntry{{FieldID: 1, ChildIndex: 2, Inherited: true}},
		PublicSymbolMap:     []uint16{0, 1, 2},
		AliasMap:            []uint16{4, 1, 5},
		AliasSequences:      []uint16{0, 6},
		LexModes:            []LexerMode{{LexState: 1, ExternalLexState: 2, ReservedWordSetID: 3}},
		PrimaryStateIDs:     []uint16{0, 1, 1},
		ReservedWords:       []uint16{0, 8},
		SupertypeSymbols:    []uint16{10},
		SupertypeMapSlices:  []MapSlice{{Index: 0, Length: 1}},
		SupertypeMapEntries: []uint16{11},
		ExternalScanner: ExternalScanner{
			States:    []bool{false, true},
			SymbolMap: []uint16{12},
		},
	}
	main := &LexTable{
		States: []LexState{
			{Count: 2, EOFState: 1, HasEOF: true, EOFSkip: true},
			{Start: 2, Accept: 3, HasAccept: true},
		},
		Ranges: []LexRange{
			{Lo: -2147483648, Hi: -1, State: 1},
			{Lo: 'a', Hi: 0x10ffff, State: 1, Skip: true},
		},
	}
	keyword := &LexTable{States: []LexState{{Accept: 5, HasAccept: true}}}
	return l, main, keyword
}

// TestPackRoundTrip makes sure that Unpack reads each table that Pack
// writes, and the lex tables.
func TestPackRoundTrip(t *testing.T) {
	t.Parallel()
	want, main, keyword := packedTables()
	got := &Language{ABIVersion: 15, Name: "test"}
	got.Unpack(Pack(want, main, keyword))
	if got.ABIVersion != 15 || got.Name != "test" {
		t.Errorf("Unpack changed a field that is not a table: %d, %q", got.ABIVersion, got.Name)
	}
	for _, name := range []string{
		"ParseTable", "SmallParseTable", "SmallParseTableMap", "ParseActions",
		"FieldMapSlices", "FieldMapEntries", "PublicSymbolMap", "AliasMap",
		"AliasSequences", "LexModes", "PrimaryStateIDs", "ReservedWords",
		"SupertypeSymbols", "SupertypeMapSlices", "SupertypeMapEntries",
	} {
		g := reflect.ValueOf(got).Elem().FieldByName(name).Interface()
		w := reflect.ValueOf(want).Elem().FieldByName(name).Interface()
		if !reflect.DeepEqual(g, w) {
			t.Errorf("%s = %v, want %v", name, g, w)
		}
	}
	if !reflect.DeepEqual(got.ExternalScanner.States, want.ExternalScanner.States) ||
		!reflect.DeepEqual(got.ExternalScanner.SymbolMap, want.ExternalScanner.SymbolMap) {
		t.Errorf("ExternalScanner = %v, want %v", got.ExternalScanner, want.ExternalScanner)
	}
	if got.LexFn == nil || got.KeywordLexFn == nil {
		t.Errorf("Unpack did not set the lex functions")
	}
}

// TestPackLexTables makes sure that unpack reads the lex tables that Pack
// writes.
func TestPackLexTables(t *testing.T) {
	t.Parallel()
	l, main, keyword := packedTables()
	gotMain, gotKeyword := (&Language{}).unpack(Pack(l, main, keyword))
	if !reflect.DeepEqual(gotMain, main) {
		t.Errorf("the main lex table = %+v, want %+v", gotMain, main)
	}
	if !reflect.DeepEqual(gotKeyword, keyword) {
		t.Errorf("the keyword lex table = %+v, want %+v", gotKeyword, keyword)
	}
}

// TestPackNoKeywordLexTable makes sure that a language with no keyword lex
// table has no keyword lex function after Unpack.
func TestPackNoKeywordLexTable(t *testing.T) {
	t.Parallel()
	l, main, _ := packedTables()
	got := &Language{}
	got.Unpack(Pack(l, main, nil))
	if got.KeywordLexFn != nil {
		t.Errorf("KeywordLexFn is set, want nil")
	}
	if got.LexFn == nil {
		t.Errorf("LexFn is nil, want the main lex function")
	}
}

// TestPackEmptyTables makes sure that a table with no entries is nil after
// Unpack, as a table that the Go backend left out was.
func TestPackEmptyTables(t *testing.T) {
	t.Parallel()
	got := &Language{}
	got.Unpack(Pack(&Language{}, &LexTable{States: []LexState{{}}}, nil))
	if got.SmallParseTable != nil || got.ParseActions != nil || got.LexModes != nil || got.ExternalScanner.States != nil {
		t.Errorf("Unpack made an empty table that is not nil: %+v", got)
	}
}

// TestUnpackPanicsOnBadInput makes sure that Unpack panics on bytes that
// Pack did not write.
func TestUnpackPanicsOnBadInput(t *testing.T) {
	t.Parallel()
	l, main, keyword := packedTables()
	packed := Pack(l, main, keyword)
	for _, bad := range []string{"", "\xff", packed[:len(packed)/2]} {
		func() {
			defer func() {
				if recover() == nil {
					t.Errorf("Unpack(%q) did not panic", bad)
				}
			}()
			(&Language{}).Unpack(bad)
		}()
	}
}
