package generate

import (
	"cmp"
	"encoding/binary"
	"iter"
	"maps"
	"math"
	"slices"
)

// This file ports crates/generate/src/tables.rs: the parse table and the lex
// tables that the generator builds and renders. It also holds IndexMap, the
// Go form of the map of the indexmap crate that the parse states use.

// ProductionInfoID is the index of a ProductionInfo in a parse table.
//
// ProductionInfoID is ProductionInfoId.
type ProductionInfoID = uint32

// ParseStateID is the index of a state in a parse table.
//
// ParseStateID is ParseStateId.
type ParseStateID = uint32

// LexStateID is the index of a state in a lex table.
//
// LexStateID is LexStateId.
type LexStateID = uint32

// ParseActionKind is the kind of a parse action.
type ParseActionKind uint8

// The kinds of parse action, in the order of the enum ParseAction.
const (
	ParseActionAccept ParseActionKind = iota
	ParseActionShift
	ParseActionShiftExtra
	ParseActionRecover
	ParseActionReduce
)

// ParseAction is an action of the parser for a lookahead token.
//
// ParseAction is ParseAction, an enum with data upstream. The fields that a
// kind uses are:
//
//   - ParseActionShift: State and IsRepetition.
//   - ParseActionReduce: Symbol, ChildCount, DynamicPrecedence and
//     ProductionID.
//
// A field that the kind does not use is zero, so two actions compare with ==.
type ParseAction struct {
	Kind              ParseActionKind
	State             ParseStateID
	IsRepetition      bool
	Symbol            Symbol
	ChildCount        uint16
	DynamicPrecedence int32
	ProductionID      uint16
}

// GotoActionKind is the kind of a goto action.
type GotoActionKind uint8

// The kinds of goto action, in the order of the enum GotoAction.
const (
	GotoActionGoto GotoActionKind = iota
	GotoActionShiftExtra
)

// GotoAction is the action of the parser for a non-terminal: go to a state,
// or shift an extra.
//
// GotoAction is GotoAction, an enum with data upstream. Only GotoActionGoto
// uses State, and State is zero for GotoActionShiftExtra, so two actions
// compare with ==.
type GotoAction struct {
	Kind  GotoActionKind
	State ParseStateID
}

// ActionList is the list of actions of one entry of the parse table.
//
// ActionList is ActionList. Upstream holds a list of one action inline, and
// its slice is the same as the Go slice. Two lists are equal when their
// actions are equal, so they compare with slices.Equal. A copy of an
// ActionList shares its memory, so a list that is copied and then changed
// must be copied with Clone.
type ActionList []ParseAction

// Push adds an action at the end of the list.
//
// Push is ActionList::push.
func (l *ActionList) Push(action ParseAction) {
	*l = append(*l, action)
}

// Pop removes the last action and returns it, and false when the list is
// empty.
//
// Pop is ActionList::pop.
func (l *ActionList) Pop() (ParseAction, bool) {
	n := len(*l)
	if n == 0 {
		return ParseAction{}, false
	}
	action := (*l)[n-1]
	*l = (*l)[:n-1]
	return action, true
}

// Clear removes every action.
//
// Clear is ActionList::clear.
func (l *ActionList) Clear() {
	*l = nil
}

// KeepLast removes every action but the last one.
//
// KeepLast is ActionList::keep_last.
func (l *ActionList) KeepLast() {
	if n := len(*l); n > 1 {
		*l = ActionList{(*l)[n-1]}
	}
}

// ActionListFromSlice returns a list that holds a copy of the actions.
//
// ActionListFromSlice is ActionList::from_slice.
func ActionListFromSlice(actions []ParseAction) ActionList {
	if len(actions) == 0 {
		return nil
	}
	return slices.Clone(ActionList(actions))
}

// Clone returns a copy of the list.
//
// Clone is the Clone of ActionList.
func (l ActionList) Clone() ActionList {
	return ActionListFromSlice(l)
}

// appendActionListKey appends to buf the key of a list: bytes that are the
// same for two equal lists, for a map key. It stands in for the Hash of
// ActionList. Every field of each action goes in the key, and the fields that
// a kind does not use are zero.
func appendActionListKey(buf []byte, list []ParseAction) []byte {
	for _, a := range list {
		buf = append(buf, byte(a.Kind), byte(boolWord(a.IsRepetition)))
		buf = binary.LittleEndian.AppendUint32(buf, a.State)
		buf = binary.LittleEndian.AppendUint64(buf, a.Symbol.packedKey())
		buf = binary.LittleEndian.AppendUint16(buf, a.ChildCount)
		buf = binary.LittleEndian.AppendUint32(buf, uint32(a.DynamicPrecedence))
		buf = binary.LittleEndian.AppendUint16(buf, a.ProductionID)
	}
	return buf
}

// ActionListID is the index of an action list in an ActionListPool. Its high
// bit tells whether the list is reusable.
//
// ActionListID is ActionListId.
type ActionListID uint32

// actionListReusableBit is the bit of an ActionListID that tells whether the
// list is reusable. ActionListPool holds one entry for each list that is not
// the same as another. In practice, there are only a few thousand of these,
// and render limits the number of tables to math.MaxUint16. These ids never
// come close to 2^31, so the top bit is free to tell whether a list is
// reusable.
//
// actionListReusableBit is ActionListId::REUSABLE_BIT.
const actionListReusableBit uint32 = 1 << 31

// NewActionListID returns the id of the list at an index.
//
// NewActionListID is ActionListId::new.
func NewActionListID(index uint32, reusable bool) ActionListID {
	if index >= actionListReusableBit {
		panic("generate: an ActionListID index uses the reusable bit")
	}
	if reusable {
		return ActionListID(index | actionListReusableBit)
	}
	return ActionListID(index)
}

// Index returns the index of the list in its pool.
//
// Index is ActionListId::index.
func (id ActionListID) Index() int {
	return int(uint32(id) &^ actionListReusableBit)
}

// Reusable reports whether the list is reusable.
//
// Reusable is ActionListId::reusable.
func (id ActionListID) Reusable() bool {
	return uint32(id)&actionListReusableBit != 0
}

// SetReusable sets whether the list is reusable.
//
// SetReusable is ActionListId::set_reusable.
func (id *ActionListID) SetReusable(reusable bool) {
	v := uint32(*id) &^ actionListReusableBit
	if reusable {
		v |= actionListReusableBit
	}
	*id = ActionListID(v)
}

// listRange is the range of one list in an ActionListPool or a
// SymbolListPool.
//
// listRange is ListRange.
type listRange struct {
	offset uint32
	len    uint32
}

// ActionListPool holds each action list of the terminal entries of the parse
// table once.
//
// Every entry of a state and a terminal has an action list, but in a grammar
// 98 to 99 percent of these lists are the same as another list. Each entry
// holds an ActionListID. The id is the index of a range, and the range is the
// slice of the actions of one list.
//
// The builder of the parse table interns the lists of each state into this
// pool as it completes the state, and every list becomes an id. Then minimize
// changes the targets of the shift actions in the pool. Canonicalize builds
// the pool again before render, with each list stored once. The list at
// index 0 of the pool is always the empty list.
//
// ActionListPool is ActionListPool. The zero ActionListPool is empty and
// ready to use.
type ActionListPool struct {
	actions      []ParseAction
	ranges       []listRange
	remapScratch []bool
	// keyScratch is scratch for Intern: the key of the list that it looks
	// up. Then a lookup does not allocate.
	keyScratch []byte
}

// Push adds a list to the pool and returns its index.
//
// Push is ActionListPool::push.
func (p *ActionListPool) Push(list []ParseAction) uint32 {
	index := uint32(len(p.ranges))
	offset := uint32(len(p.actions))
	p.actions = append(p.actions, list...)
	p.ranges = append(p.ranges, listRange{offset: offset, len: uint32(len(list))})
	return index
}

// Get returns the actions of a list.
//
// Get is ActionListPool::get.
func (p *ActionListPool) Get(id ActionListID) []ParseAction {
	r := p.ranges[id.Index()]
	return p.actions[r.offset : r.offset+r.len]
}

// Len returns the number of lists in the pool.
//
// Len is ActionListPool::len.
func (p *ActionListPool) Len() int {
	return len(p.ranges)
}

// Intern returns the index of a list. When dedup does not hold the list yet,
// Intern adds the list to the pool and to dedup. Make dedup with
// make(map[string]uint32).
//
// Intern is ActionListPool::intern. Upstream keys dedup with the list, and
// the Go key is the string of appendActionListKey. Upstream only looks up
// dedup.
func (p *ActionListPool) Intern(dedup map[string]uint32, list ActionList) uint32 {
	p.keyScratch = appendActionListKey(p.keyScratch[:0], list)
	if index, ok := dedup[string(p.keyScratch)]; ok {
		return index
	}
	index := p.Push(list)
	dedup[string(p.keyScratch)] = index
	return index
}

// Canonicalize builds the pool again, with only the lists that the states
// use, each stored once, and changes the ids of the states to the new
// indices. The empty list gets index 0.
//
// Canonicalize is ActionListPool::canonicalize.
func (p *ActionListPool) Canonicalize(states []ParseState) {
	oldActions, oldRanges := p.actions, p.ranges
	p.actions, p.ranges = nil, nil
	ids := make(map[string]uint32)
	// the "no action" default of render
	p.Intern(ids, nil)
	oldToNew := make([]uint32, len(oldRanges))
	for i := range oldToNew {
		oldToNew[i] = math.MaxUint32
	}
	for i := range states {
		entryIDs := states[i].TerminalEntries.IDs()
		for j := range entryIDs {
			id := &entryIDs[j]
			oldIndex := id.Index()
			newIndex := oldToNew[oldIndex]
			// INVARIANT: [`ParseTableEntry::index`] can never return `u32::MAX`
			if newIndex == math.MaxUint32 {
				r := oldRanges[oldIndex]
				list := ActionListFromSlice(oldActions[r.offset : r.offset+r.len])
				newIndex = p.Intern(ids, list)
				oldToNew[oldIndex] = newIndex
			}
			*id = NewActionListID(newIndex, id.Reusable())
		}
	}
}

// ParseTableEntry is the entry of the parse table for a state and a terminal,
// while the table is built.
//
// ParseTableEntry is ParseTableEntry.
type ParseTableEntry struct {
	Actions  ActionList
	Reusable bool
}

// ParseStateEntries holds the entries of a parse state, one for each
// symbol, sorted by symbol. The zero ParseStateEntries is empty and ready to
// use.
//
// ParseStateEntries is ParseStateEntries, a Vec<(Symbol, V)>.
type ParseStateEntries[V any] struct {
	entries []parseStateEntry[V]
}

// parseStateEntry is a symbol and its value.
//
// parseStateEntry is (Symbol, V).
type parseStateEntry[V any] struct {
	symbol Symbol
	value  V
}

// SymbolListID is the index of a list in a SymbolListPool.
//
// SymbolListID is SymbolListId.
type SymbolListID uint32

// Index returns the index of the list.
//
// Index is SymbolListId::index.
func (id SymbolListID) Index() int {
	return int(id)
}

// SymbolListPool holds lists of grammar symbols, each list once. The zero
// SymbolListPool holds the empty list at index 0.
//
// SymbolListPool is SymbolListPool. The zero SymbolListPool is
// SymbolListPool::default, and Intern adds its empty list when it adds the
// first list. newSymbolListPool is SymbolListPool::new. Upstream finds the id
// of a list in a HashTable, which it only looks up, and the Go form uses a
// map keyed by the string of buildParseSymbolsKey.
type SymbolListPool struct {
	symbols []Symbol
	ranges  []listRange
	// ids holds the id of every list, by its key. It is nil until the pool
	// adds a list.
	ids map[string]SymbolListID
	// keyScratch is scratch for Intern: the key of the list that it looks
	// up. Then a lookup does not allocate.
	keyScratch []byte
}

// newSymbolListPool returns a pool with no list.
//
// newSymbolListPool is SymbolListPool::new.
func newSymbolListPool() SymbolListPool {
	return SymbolListPool{ids: make(map[string]SymbolListID)}
}

// Len returns the number of lists in the pool.
//
// Len is SymbolListPool::len.
func (p *SymbolListPool) Len() int {
	if p.ids == nil {
		// The empty list, which the zero pool holds.
		return 1
	}
	return len(p.ranges)
}

// Get returns the symbols of a list.
//
// Get is SymbolListPool::get.
func (p *SymbolListPool) Get(id SymbolListID) []Symbol {
	if p.ids == nil {
		// The empty list, which the zero pool holds.
		return nil
	}
	r := p.ranges[id.Index()]
	return p.symbols[r.offset : r.offset+r.len : r.offset+r.len]
}

// Intern returns the id of a list, and adds the list when it is new.
//
// Intern is SymbolListPool::intern.
func (p *SymbolListPool) Intern(symbols []Symbol) SymbolListID {
	if p.ids == nil {
		p.ids = make(map[string]SymbolListID)
		p.add("", nil)
	}
	p.keyScratch = appendBuildParseSymbolsKey(p.keyScratch[:0], symbols)
	if id, ok := p.ids[string(p.keyScratch)]; ok {
		return id
	}
	return p.add(string(p.keyScratch), symbols)
}

// add adds a list with a key to the pool, and returns its id.
//
// add is the part of SymbolListPool::intern that adds a new list.
func (p *SymbolListPool) add(key string, symbols []Symbol) SymbolListID {
	id := SymbolListID(len(p.ranges))
	p.ranges = append(p.ranges, listRange{
		offset: uint32(len(p.symbols)),
		len:    uint32(len(symbols)),
	})
	p.symbols = append(p.symbols, symbols...)
	p.ids[key] = id
	return id
}

// TerminalEntries holds the terminal entries of a parse state: the action
// list for each lookahead, sorted by symbol. Their symbols are a list in the
// SymbolListPool of the table. The zero TerminalEntries is empty.
//
// TerminalEntries is TerminalEntries.
type TerminalEntries struct {
	symbols SymbolListID
	ids     []ActionListID
}

// NewTerminalEntries returns the entries with the symbols of a list and their
// action list ids.
//
// NewTerminalEntries is TerminalEntries::new.
func NewTerminalEntries(symbols SymbolListID, ids []ActionListID) TerminalEntries {
	return TerminalEntries{symbols: symbols, ids: ids}
}

// Symbols returns the id of the symbols of the entries in the SymbolListPool
// of the table.
//
// Symbols is TerminalEntries::symbols.
func (e *TerminalEntries) Symbols() SymbolListID {
	return e.symbols
}

// IDs returns the action list id of each entry, in the order of the symbols.
// The caller can change the ids.
//
// IDs is TerminalEntries::ids and TerminalEntries::ids_mut.
func (e *TerminalEntries) IDs() []ActionListID {
	return e.ids
}

// Len returns the number of entries.
//
// Len is TerminalEntries::len.
func (e *TerminalEntries) Len() int {
	return len(e.ids)
}

// Keys returns the symbols of the entries, in order.
//
// Keys is TerminalEntries::keys.
func (e *TerminalEntries) Keys(pool *SymbolListPool) []Symbol {
	return pool.Get(e.symbols)
}

// All returns each symbol and its action list id, in order.
//
// All is TerminalEntries::iter.
func (e *TerminalEntries) All(pool *SymbolListPool) iter.Seq2[Symbol, ActionListID] {
	return func(yield func(Symbol, ActionListID) bool) {
		for i, symbol := range e.Keys(pool) {
			if !yield(symbol, e.ids[i]) {
				return
			}
		}
	}
}

// AllMut returns each symbol and a pointer to its action list id, in order.
//
// AllMut is TerminalEntries::iter_mut.
func (e *TerminalEntries) AllMut(pool *SymbolListPool) iter.Seq2[Symbol, *ActionListID] {
	return func(yield func(Symbol, *ActionListID) bool) {
		for i, symbol := range e.Keys(pool) {
			if !yield(symbol, &e.ids[i]) {
				return
			}
		}
	}
}

// ContainsKey reports whether there is an entry for symbol.
//
// ContainsKey is TerminalEntries::contains_key.
func (e *TerminalEntries) ContainsKey(pool *SymbolListPool, symbol Symbol) bool {
	_, ok := slices.BinarySearchFunc(e.Keys(pool), symbol, CompareSymbol)
	return ok
}

// Insert sets the action list id for symbol.
//
// Insert is TerminalEntries::insert.
func (e *TerminalEntries) Insert(pool *SymbolListPool, symbol Symbol, id ActionListID) {
	if index, ok := slices.BinarySearchFunc(e.Keys(pool), symbol, CompareSymbol); ok {
		e.ids[index] = id
		return
	}
	e.insertSorted(pool, []parseStateEntry[ActionListID]{{symbol: symbol, value: id}})
}

// insertSorted inserts newEntries, whose symbols must be strictly increasing
// and must have no entry.
//
// insertSorted is TerminalEntries::insert_sorted. Upstream checks the
// symbols only with debug_assert.
func (e *TerminalEntries) insertSorted(pool *SymbolListPool, newEntries []parseStateEntry[ActionListID]) {
	if len(newEntries) == 0 {
		return
	}
	symbols := pool.Get(e.symbols)
	n := len(symbols) + len(newEntries)
	mergedSymbols := make([]Symbol, 0, n)
	mergedIDs := make([]ActionListID, 0, n)
	j := 0
	for i, symbol := range symbols {
		for j < len(newEntries) && CompareSymbol(newEntries[j].symbol, symbol) < 0 {
			mergedSymbols = append(mergedSymbols, newEntries[j].symbol)
			mergedIDs = append(mergedIDs, newEntries[j].value)
			j++
		}
		mergedSymbols = append(mergedSymbols, symbol)
		mergedIDs = append(mergedIDs, e.ids[i])
	}
	for _, entry := range newEntries[j:] {
		mergedSymbols = append(mergedSymbols, entry.symbol)
		mergedIDs = append(mergedIDs, entry.value)
	}
	e.symbols = pool.Intern(mergedSymbols)
	e.ids = mergedIDs
}

// NonterminalEntries holds the non-terminal entries of a parse state: what
// to do after a reduction to each non-terminal.
//
// NonterminalEntries is NonterminalEntries.
type NonterminalEntries = ParseStateEntries[GotoAction]

// Len returns the number of entries.
//
// Len is ParseStateEntries::len.
func (e *ParseStateEntries[V]) Len() int {
	return len(e.entries)
}

// All returns each symbol and its value, in order.
//
// All is ParseStateEntries::iter, and the IntoIterator of
// ParseStateEntries.
func (e *ParseStateEntries[V]) All() iter.Seq2[Symbol, V] {
	return func(yield func(Symbol, V) bool) {
		for _, entry := range e.entries {
			if !yield(entry.symbol, entry.value) {
				return
			}
		}
	}
}

// Keys returns each symbol, in order.
//
// Keys is ParseStateEntries::keys.
func (e *ParseStateEntries[V]) Keys() iter.Seq[Symbol] {
	return func(yield func(Symbol) bool) {
		for _, entry := range e.entries {
			if !yield(entry.symbol) {
				return
			}
		}
	}
}

// position returns the index of the entry of symbol and true, or the index
// where it would go and false.
//
// position is ParseStateEntries::position.
func (e *ParseStateEntries[V]) position(symbol Symbol) (int, bool) {
	return slices.BinarySearchFunc(e.entries, symbol, func(entry parseStateEntry[V], symbol Symbol) int {
		return CompareSymbol(entry.symbol, symbol)
	})
}

// Get returns the value of symbol, and false when there is no entry for
// symbol.
//
// Get is ParseStateEntries::get.
func (e *ParseStateEntries[V]) Get(symbol Symbol) (V, bool) {
	index, ok := e.position(symbol)
	if !ok {
		var zero V
		return zero, false
	}
	return e.entries[index].value, true
}

// Insert sets the value for symbol.
//
// Insert is ParseStateEntries::insert.
func (e *ParseStateEntries[V]) Insert(symbol Symbol, value V) {
	index, ok := e.position(symbol)
	if ok {
		e.entries[index].value = value
		return
	}
	e.entries = slices.Insert(e.entries, index, parseStateEntry[V]{symbol: symbol, value: value})
}

// Push adds an entry for symbol, which must sort after every symbol of the
// entries.
//
// Push is ParseStateEntries::push. Upstream checks the symbol only with
// debug_assert.
func (e *ParseStateEntries[V]) Push(symbol Symbol, value V) {
	e.entries = append(e.entries, parseStateEntry[V]{symbol: symbol, value: value})
}

// ShrinkToFit gives back the capacity that the entries grew into.
//
// ShrinkToFit is ParseStateEntries::shrink_to_fit.
func (e *ParseStateEntries[V]) ShrinkToFit() {
	if len(e.entries) == cap(e.entries) {
		return
	}
	if len(e.entries) == 0 {
		e.entries = nil
		return
	}
	entries := make([]parseStateEntry[V], len(e.entries))
	copy(entries, e.entries)
	e.entries = entries
}

// asSlice returns the entries.
//
// asSlice is ParseStateEntries::as_slice.
func (e *ParseStateEntries[V]) asSlice() []parseStateEntry[V] {
	return e.entries
}

// mergeSorted merges other into the entries, both sorted by symbol, and
// keeps the entry of e for a symbol that both have. newEntries is a buffer
// for the entries of other that e lacks.
//
// mergeSorted is ParseStateEntries::merge_sorted.
func (e *ParseStateEntries[V]) mergeSorted(other []parseStateEntry[V], newEntries *[]parseStateEntry[V]) {
	// Most merges are between lists with the same symbols.
	if len(e.entries) == len(other) && slices.EqualFunc(e.entries, other, func(a, b parseStateEntry[V]) bool {
		return a.symbol == b.symbol
	}) {
		return
	}

	// The rest rarely add more than a few entries, so find those first.
	*newEntries = (*newEntries)[:0]
	i := 0
	for _, entry := range other {
		for i < len(e.entries) && CompareSymbol(e.entries[i].symbol, entry.symbol) < 0 {
			i++
		}
		if i >= len(e.entries) || e.entries[i].symbol != entry.symbol {
			*newEntries = append(*newEntries, entry)
		}
	}
	e.insertSorted(*newEntries)
}

// insertSorted inserts newEntries, sorted by symbol, into the entries, also
// sorted by symbol, which have none of their symbols.
//
// insertSorted is ParseStateEntries::insert_sorted.
func (e *ParseStateEntries[V]) insertSorted(newEntries []parseStateEntry[V]) {
	if len(newEntries) == 0 {
		return
	}
	// Insert them from the back, moving the entries between them a block at a time.
	end := len(e.entries)
	if n := end + len(newEntries); cap(e.entries) < n {
		entries := make([]parseStateEntry[V], end, n)
		copy(entries, e.entries)
		e.entries = entries
	}
	e.entries = e.entries[:end+len(newEntries)]
	for j, entry := range slices.Backward(newEntries) {
		at, _ := slices.BinarySearchFunc(e.entries[:end], entry.symbol, func(a parseStateEntry[V], symbol Symbol) int {
			return CompareSymbol(a.symbol, symbol)
		})
		copy(e.entries[at+j+1:], e.entries[at:end])
		e.entries[at+j] = entry
		end = at
	}
}

// ParseState is a state of the parse table.
//
// ParseState is ParseState. The zero ParseState is ParseState::default. A
// ParseState holds IndexMaps, so it must not be copied while it is in use
// (see IndexMap).
type ParseState struct {
	ID                 ParseStateID
	TerminalEntries    TerminalEntries
	NonterminalEntries NonterminalEntries
	ReservedWords      TokenSet
	LexStateID         LexStateID
	ExternalLexStateID LexStateID
	CoreID             uint32
	HasEOFGatedReduce  bool
}

// FieldLocation is where a field is in a production: the index of the child,
// and whether the child only passes on the field of a hidden child.
//
// FieldLocation is FieldLocation.
type FieldLocation struct {
	Index     uint32
	Inherited bool
}

// FieldMap maps the name of a field to its locations.
//
// FieldMap is BTreeMap<StrId, Vec<FieldLocation>>, which iterates in the
// order of the names. Sorted gives that order.
type FieldMap map[StrID][]FieldLocation

// Sorted returns each name and its locations, in the order of the names. It
// ports nothing of upstream.
func (m FieldMap) Sorted() iter.Seq2[StrID, []FieldLocation] {
	return func(yield func(StrID, []FieldLocation) bool) {
		for _, name := range slices.Sorted(maps.Keys(m)) {
			if !yield(name, m[name]) {
				return
			}
		}
	}
}

// ProductionInfo is the aliases and the fields of a production. A zero Alias
// in AliasSequence stands for the None of upstream, because no alias has the
// zero StrID.
//
// ProductionInfo is ProductionInfo. The zero ProductionInfo is
// ProductionInfo::default.
type ProductionInfo struct {
	AliasSequence []Alias
	FieldMap      FieldMap
}

// Equal reports whether two infos hold the same aliases and fields.
//
// Equal is the PartialEq of ProductionInfo.
func (p *ProductionInfo) Equal(other *ProductionInfo) bool {
	return slices.Equal(p.AliasSequence, other.AliasSequence) &&
		maps.EqualFunc(p.FieldMap, other.FieldMap, slices.Equal)
}

// ParseTable is the parse table.
//
// ParseTable is ParseTable. The zero ParseTable is ParseTable::default.
type ParseTable struct {
	States                     []ParseState
	ActionLists                ActionListPool
	SymbolLists                SymbolListPool
	Symbols                    []Symbol
	ProductionInfos            []ProductionInfo
	MaxAliasedProductionLength int
	ExternalLexStates          []TokenSet
}

// AdvanceAction is the action of the lexer that moves to a state.
//
// AdvanceAction is AdvanceAction.
type AdvanceAction struct {
	State       LexStateID
	InMainToken bool
}

// CompareAdvanceAction orders two actions by state, then by InMainToken.
//
// CompareAdvanceAction is the Ord of AdvanceAction.
func CompareAdvanceAction(a, b AdvanceAction) int {
	return cmp.Or(cmp.Compare(a.State, b.State), compareBool(a.InMainToken, b.InMainToken))
}

// LexAdvance is a set of characters and the action of the lexer on them.
//
// LexAdvance is (CharacterSet, AdvanceAction).
type LexAdvance struct {
	Chars  CharacterSet
	Action AdvanceAction
}

// LexState is a state of a lex table. HasAcceptAction and HasEOFAction are
// false for the None of upstream.
//
// LexState is LexState. The zero LexState is LexState::default.
type LexState struct {
	AcceptAction    Symbol
	HasAcceptAction bool
	EOFAction       AdvanceAction
	HasEOFAction    bool
	AdvanceActions  []LexAdvance
}

// Equal reports whether two states are the same.
//
// Equal is the PartialEq of LexState.
func (s *LexState) Equal(other *LexState) bool {
	return CompareLexState(s, other) == 0
}

// CompareLexState orders two states by the accept action, then by the action
// at the end of the input, then by the advance actions. None comes before a
// value.
//
// CompareLexState is the Ord of LexState.
func CompareLexState(a, b *LexState) int {
	if c := compareBool(a.HasAcceptAction, b.HasAcceptAction); c != 0 {
		return c
	}
	if a.HasAcceptAction {
		if c := CompareSymbol(a.AcceptAction, b.AcceptAction); c != 0 {
			return c
		}
	}
	if c := compareBool(a.HasEOFAction, b.HasEOFAction); c != 0 {
		return c
	}
	if a.HasEOFAction {
		if c := CompareAdvanceAction(a.EOFAction, b.EOFAction); c != 0 {
			return c
		}
	}
	return slices.CompareFunc(a.AdvanceActions, b.AdvanceActions, func(x, y LexAdvance) int {
		return cmp.Or(x.Chars.Compare(y.Chars), CompareAdvanceAction(x.Action, y.Action))
	})
}

// LexTable is a lex table.
//
// LexTable is LexTable. The zero LexTable is LexTable::default.
type LexTable struct {
	States []LexState
}

// NewParseTableEntry returns an entry with no actions that is reusable.
//
// NewParseTableEntry is ParseTableEntry::new.
func NewParseTableEntry() ParseTableEntry {
	return ParseTableEntry{Reusable: true}
}

// Clone returns a copy of the entry.
//
// Clone is the Clone of ParseTableEntry.
func (e ParseTableEntry) Clone() ParseTableEntry {
	return ParseTableEntry{Actions: e.Actions.Clone(), Reusable: e.Reusable}
}

// IsEndOfNonTerminalExtra reports whether the state ends a non-terminal
// extra.
//
// IsEndOfNonTerminalExtra is ParseState::is_end_of_non_terminal_extra.
func (s *ParseState) IsEndOfNonTerminalExtra(symbolLists *SymbolListPool) bool {
	return s.TerminalEntries.ContainsKey(symbolLists, SymbolEndOfNonTerminalExtraValue)
}

// ReferencedStates returns each state that s refers to: the target of each
// shift action of the terminal entries, in the order of the entries, then the
// target of each goto action of the non-terminal entries.
//
// ReferencedStates is ParseState::referenced_states.
func (s *ParseState) ReferencedStates(pool *ActionListPool) iter.Seq[ParseStateID] {
	return func(yield func(ParseStateID) bool) {
		for _, id := range s.TerminalEntries.IDs() {
			for _, action := range pool.Get(id) {
				if action.Kind == ParseActionShift && !yield(action.State) {
					return
				}
			}
		}
		for _, action := range s.NonterminalEntries.All() {
			if action.Kind == GotoActionGoto && !yield(action.State) {
				return
			}
		}
	}
}

// UpdateNonterminalReferences changes the target of each goto action of the
// non-terminal entries to what f returns for it. f gets the target and the
// state.
//
// UpdateNonterminalReferences is ParseState::update_nonterminal_references.
func (s *ParseState) UpdateNonterminalReferences(f func(ParseStateID, *ParseState) ParseStateID) {
	type update struct {
		index    int
		newState ParseStateID
	}
	var updates []update
	index := 0
	for _, action := range s.NonterminalEntries.All() {
		if action.Kind == GotoActionGoto {
			result := f(action.State, s)
			if result != action.State {
				updates = append(updates, update{index: index, newState: result})
			}
		}
		index++
	}
	for _, u := range updates {
		s.NonterminalEntries.entries[u.index].value = GotoAction{Kind: GotoActionGoto, State: u.newState}
	}
}

// RemapTerminalReferences changes the target of each shift action to what f
// returns for it. It changes only the lists of the pool that a state uses.
//
// RemapTerminalReferences is ParseTable::remap_terminal_references.
func (t *ParseTable) RemapTerminalReferences(f func(ParseStateID) ParseStateID) {
	p := &t.ActionLists
	if n := p.Len(); len(p.remapScratch) < n {
		p.remapScratch = append(p.remapScratch, make([]bool, n-len(p.remapScratch))...)
	} else {
		p.remapScratch = p.remapScratch[:n]
	}
	clear(p.remapScratch)
	for i := range t.States {
		for _, id := range t.States[i].TerminalEntries.IDs() {
			p.remapScratch[id.Index()] = true
		}
	}
	for index, r := range p.ranges {
		if !p.remapScratch[index] {
			continue
		}
		for i := r.offset; i < r.offset+r.len; i++ {
			if action := &p.actions[i]; action.Kind == ParseActionShift {
				action.State = f(action.State)
			}
		}
	}
}

// IndexMap is a map that keeps its keys in the order in which they were first
// inserted. The zero IndexMap is empty and ready to use.
//
// An IndexMap must not be copied while it is in use, because a copy shares
// part of its memory with the original. Copy it with Clone. A pointer that a
// method returns into the map is valid only until the next insert of a new
// key.
//
// IndexMap is IndexMap of the indexmap crate. Upstream hashes its keys with
// FxHasher, which decides only how a key is found, not the order.
type IndexMap[K comparable, V any] struct {
	keys    []K
	values  []V
	indices map[K]int
}

// Len returns the number of entries.
//
// Len is IndexMap::len.
func (m *IndexMap[K, V]) Len() int {
	return len(m.keys)
}

// IsEmpty reports whether the map has no entries.
//
// IsEmpty is IndexMap::is_empty.
func (m *IndexMap[K, V]) IsEmpty() bool {
	return len(m.keys) == 0
}

// Get returns the value of a key, and false when the map does not hold the
// key.
//
// Get is IndexMap::get.
func (m *IndexMap[K, V]) Get(key K) (V, bool) {
	if i, ok := m.indices[key]; ok {
		return m.values[i], true
	}
	var zero V
	return zero, false
}

// GetMut returns a pointer to the value of a key, and nil when the map does
// not hold the key.
//
// GetMut is IndexMap::get_mut.
func (m *IndexMap[K, V]) GetMut(key K) *V {
	if i, ok := m.indices[key]; ok {
		return &m.values[i]
	}
	return nil
}

// ContainsKey reports whether the map holds a key.
//
// ContainsKey is IndexMap::contains_key.
func (m *IndexMap[K, V]) ContainsKey(key K) bool {
	_, ok := m.indices[key]
	return ok
}

// GetIndexOf returns the index of a key, and false when the map does not hold
// the key.
//
// GetIndexOf is IndexMap::get_index_of.
func (m *IndexMap[K, V]) GetIndexOf(key K) (int, bool) {
	i, ok := m.indices[key]
	return i, ok
}

// GetIndex returns the key and the value at an index, and false when the
// index is not before Len.
//
// GetIndex is IndexMap::get_index.
func (m *IndexMap[K, V]) GetIndex(i int) (K, V, bool) {
	if i < 0 || i >= len(m.keys) {
		var (
			k K
			v V
		)
		return k, v, false
	}
	return m.keys[i], m.values[i], true
}

// GetIndexMut returns the key and a pointer to the value at an index, and
// false when the index is not before Len.
//
// GetIndexMut is IndexMap::get_index_mut.
func (m *IndexMap[K, V]) GetIndexMut(i int) (K, *V, bool) {
	if i < 0 || i >= len(m.keys) {
		var k K
		return k, nil, false
	}
	return m.keys[i], &m.values[i], true
}

// Insert sets the value of a key. A new key goes at the end. A key that the
// map holds keeps its place, and Insert returns its old value and true.
//
// Insert is IndexMap::insert.
func (m *IndexMap[K, V]) Insert(key K, value V) (V, bool) {
	if i, ok := m.indices[key]; ok {
		old := m.values[i]
		m.values[i] = value
		return old, true
	}
	m.push(key, value)
	var zero V
	return zero, false
}

// push adds a new key at the end. It ports nothing of upstream.
func (m *IndexMap[K, V]) push(key K, value V) int {
	if m.indices == nil {
		m.indices = make(map[K]int)
	}
	i := len(m.keys)
	m.indices[key] = i
	m.keys = append(m.keys, key)
	m.values = append(m.values, value)
	return i
}

// GetOrInsert returns a pointer to the value of a key. When the map does not
// hold the key, GetOrInsert adds it at the end with value.
//
// GetOrInsert is IndexMap::entry(key).or_insert(value), and
// or_default with the zero value.
func (m *IndexMap[K, V]) GetOrInsert(key K, value V) *V {
	i, ok := m.indices[key]
	if !ok {
		i = m.push(key, value)
	}
	return &m.values[i]
}

// GetOrInsertFunc returns a pointer to the value of a key. When the map does
// not hold the key, GetOrInsertFunc adds it at the end with the value that f
// returns.
//
// GetOrInsertFunc is IndexMap::entry(key).or_insert_with(f).
func (m *IndexMap[K, V]) GetOrInsertFunc(key K, f func() V) *V {
	i, ok := m.indices[key]
	if !ok {
		i = m.push(key, f())
	}
	return &m.values[i]
}

// Extend inserts each key and value of seq, in order, as Insert does.
//
// Extend is the Extend of IndexMap.
func (m *IndexMap[K, V]) Extend(seq iter.Seq2[K, V]) {
	for k, v := range seq {
		m.Insert(k, v)
	}
}

// All returns each key and value, in order.
//
// All is IndexMap::iter.
func (m *IndexMap[K, V]) All() iter.Seq2[K, V] {
	return func(yield func(K, V) bool) {
		for i, k := range m.keys {
			if !yield(k, m.values[i]) {
				return
			}
		}
	}
}

// AllMut returns each key and a pointer to its value, in order.
//
// AllMut is IndexMap::iter_mut.
func (m *IndexMap[K, V]) AllMut() iter.Seq2[K, *V] {
	return func(yield func(K, *V) bool) {
		for i, k := range m.keys {
			if !yield(k, &m.values[i]) {
				return
			}
		}
	}
}

// Keys returns each key, in order.
//
// Keys is IndexMap::keys.
func (m *IndexMap[K, V]) Keys() iter.Seq[K] {
	return slices.Values(m.keys)
}

// Values returns each value, in order.
//
// Values is IndexMap::values.
func (m *IndexMap[K, V]) Values() iter.Seq[V] {
	return slices.Values(m.values)
}

// ValuesMut returns a pointer to each value, in order.
//
// ValuesMut is IndexMap::values_mut.
func (m *IndexMap[K, V]) ValuesMut() iter.Seq[*V] {
	return func(yield func(*V) bool) {
		for i := range m.values {
			if !yield(&m.values[i]) {
				return
			}
		}
	}
}

// Clone returns a copy of the map. The values are copied as Go copies them.
//
// Clone is the Clone of IndexMap.
func (m *IndexMap[K, V]) Clone() IndexMap[K, V] {
	return IndexMap[K, V]{
		keys:    slices.Clone(m.keys),
		values:  slices.Clone(m.values),
		indices: maps.Clone(m.indices),
	}
}

// Drain returns each key and value, in order, and removes them all from the
// map. The map keeps its capacity. The entries are removed when the loop
// ends, even when it ends early.
//
// Drain is IndexMap::drain(..).
func (m *IndexMap[K, V]) Drain() iter.Seq2[K, V] {
	return func(yield func(K, V) bool) {
		defer func() {
			clear(m.keys)
			clear(m.values)
			m.keys = m.keys[:0]
			m.values = m.values[:0]
			clear(m.indices)
		}()
		for i, k := range m.keys {
			if !yield(k, m.values[i]) {
				return
			}
		}
	}
}

// ShrinkToFit gives back the capacity that the map grew into, and keeps its
// entries and their order. A pointer that a method returned into the map is
// not valid after ShrinkToFit.
//
// ShrinkToFit is IndexMap::shrink_to_fit. A Go map does not shrink, so
// ShrinkToFit makes the map of indices again, with room for the entries
// only.
func (m *IndexMap[K, V]) ShrinkToFit() {
	if len(m.keys) == 0 {
		*m = IndexMap[K, V]{}
		return
	}
	keys := make([]K, len(m.keys))
	copy(keys, m.keys)
	values := make([]V, len(m.values))
	copy(values, m.values)
	indices := make(map[K]int, len(keys))
	for i, k := range keys {
		indices[k] = i
	}
	*m = IndexMap[K, V]{keys: keys, values: values, indices: indices}
}
