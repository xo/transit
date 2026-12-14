package generate

import (
	"encoding/binary"
	"slices"
	"sort"
)

// This file ports crates/generate/src/build_tables/build_lex_table.rs: the lex
// tables, which the lexer of a parser runs. Upstream writes a debug log line
// for each new entry state of a lex table. The port has no log, so it does
// not take the StrPool that upstream takes only for that line.

// LargeCharacterRangeCount is the number of ranges above which a set of
// characters is a large character set, which the parser holds in a table of
// its own.
//
// LargeCharacterRangeCount is LARGE_CHARACTER_RANGE_COUNT.
const LargeCharacterRangeCount = 8

// LargeCharacterSet is a large character set, and the token that it belongs
// to. HasSymbol is false for the None of upstream, which is a set that is not
// in the main token.
//
// LargeCharacterSet is (Option<Symbol>, CharacterSet).
type LargeCharacterSet struct {
	Symbol    Symbol
	HasSymbol bool
	Chars     CharacterSet
}

// LexTables holds the lex tables of a grammar and its large character sets.
//
// LexTables is LexTables.
type LexTables struct {
	MainLexTable       LexTable
	KeywordLexTable    LexTable
	LargeCharacterSets []LargeCharacterSet
	// TokensLexedWithSeparators holds the tokens that some lex state can
	// return with separators at their start, where other lex states skip
	// those separators.
	TokensLexedWithSeparators TokenSet
}

// BuildLexTable builds the main lex table and the keyword lex table, and sets
// the lex state of each state of the parse table.
//
// BuildLexTable is build_lex_table.
func BuildLexTable(
	parseTable *ParseTable,
	syntaxGrammar *SyntaxGrammar,
	lexicalGrammar *LexicalGrammar,
	keywords *TokenSet,
	coincidentTokenIndex *CoincidentTokenIndex,
	tokenConflictMap *TokenConflictMap,
) LexTables {
	var keywordLexTable LexTable
	if syntaxGrammar.HasWordToken {
		builder := newLexTableBuilder(lexicalGrammar)
		builder.addStateForTokens(keywords)
		keywordLexTable = builder.table
	}

	var emptyTokens, tokensAfterSeparators TokenSet
	var reached []NfaStateID
	for i, variable := range lexicalGrammar.Variables {
		if lexicalGrammar.TokenMatchesEmpty(i, &reached) {
			emptyTokens.Insert(TerminalSymbol(i))
		}
		if canSkipSeparators(lexicalGrammar, variable.StartState, &reached) {
			tokensAfterSeparators.Insert(TerminalSymbol(i))
		}
	}
	if canSkipSeparators(lexicalGrammar, lexicalGrammar.EOFStartState, &reached) {
		tokensAfterSeparators.Insert(SymbolEndValue)
	}

	type tokenSetStates struct {
		tokens        TokenSet
		parseStateIDs []ParseStateID
	}
	var parseStateIDsByTokenSet []tokenSetStates
	for i := range parseTable.States {
		state := &parseTable.States[i]
		var tokens TokenSet
		add := func(token Symbol) {
			switch token.Kind() {
			case SymbolTerminal:
				if keywords.Contains(token) {
					if syntaxGrammar.HasWordToken {
						tokens.Insert(syntaxGrammar.WordToken)
					}
				} else {
					tokens.Insert(token)
				}
			case SymbolEnd:
				tokens.Insert(token)
			case SymbolExternal, SymbolEndOfNonTerminalExtra, SymbolNonTerminal:
			}
		}
		for token := range state.TerminalEntries.Keys() {
			add(token)
		}
		for token := range state.ReservedWords.All() {
			add(token)
		}

		didMerge := false
		for e := range parseStateIDsByTokenSet {
			entry := &parseStateIDsByTokenSet[e]
			if mergeTokenSet(&entry.tokens, &tokens, &emptyTokens, &tokensAfterSeparators, tokenConflictMap, coincidentTokenIndex) {
				didMerge = true
				entry.parseStateIDs = append(entry.parseStateIDs, uint32(i))
				break
			}
		}

		if !didMerge {
			parseStateIDsByTokenSet = append(parseStateIDsByTokenSet, tokenSetStates{tokens, []ParseStateID{uint32(i)}})
		}
	}

	builder := newLexTableBuilder(lexicalGrammar)
	for e := range parseStateIDsByTokenSet {
		entry := &parseStateIDsByTokenSet[e]
		lexStateID := builder.addStateForTokens(&entry.tokens)
		for _, id := range entry.parseStateIDs {
			parseTable.States[id].LexStateID = lexStateID
		}
	}

	tokensLexedWithSeparators := builder.tokensLexedWithSeparators()
	if syntaxGrammar.HasWordToken && tokensLexedWithSeparators.Contains(syntaxGrammar.WordToken) {
		// A keyword is lexed as the word token.
		tokensLexedWithSeparators.InsertAllTerminals(keywords)
	}

	mainLexTable := builder.table
	builder.table = LexTable{}
	minimizeLexTable(&mainLexTable, parseTable)
	lexSortStates(&mainLexTable, parseTable)

	var largeCharacterSets []LargeCharacterSet
	for variableIx := range lexicalGrammar.Variables {
		symbol := TerminalSymbol(variableIx)
		builder.reset()
		symbolSet := TokenSetFrom(slices.Values([]Symbol{symbol}))
		builder.addStateForTokens(&symbolSet)
		for s := range builder.table.States {
			state := &builder.table.States[s]
			var characters CharacterSet
			for _, advance := range state.AdvanceActions {
				chars := advance.Chars
				if advance.Action.InMainToken {
					characters = characters.Add(chars)
					continue
				}

				if chars.RangeCount() > LargeCharacterRangeCount &&
					!slices.ContainsFunc(largeCharacterSets, func(set LargeCharacterSet) bool { return set.Chars.Equal(chars) }) {
					largeCharacterSets = append(largeCharacterSets, LargeCharacterSet{Chars: chars.Clone()})
				}
			}

			if characters.RangeCount() > LargeCharacterRangeCount &&
				!slices.ContainsFunc(largeCharacterSets, func(set LargeCharacterSet) bool { return set.Chars.Equal(characters) }) {
				largeCharacterSets = append(largeCharacterSets, LargeCharacterSet{Symbol: symbol, HasSymbol: true, Chars: characters})
			}
		}
	}

	return LexTables{
		MainLexTable:       mainLexTable,
		KeywordLexTable:    keywordLexTable,
		LargeCharacterSets: largeCharacterSets,

		TokensLexedWithSeparators: tokensLexedWithSeparators,
	}
}

// lexQueueEntry is a state of the lex table that waits for its actions.
//
// lexQueueEntry is QueueEntry.
type lexQueueEntry struct {
	stateID   LexStateID
	nfaStates []NfaStateID
}

// lexTableBuilder builds a lex table from the NFA of a lexical grammar.
//
// lexTableBuilder is LexTableBuilder. The queue of upstream is a VecDeque,
// and the port uses a slice with the head at index 0. The map of upstream is
// an FxHashMap<Vec<u32>, LexStateId>, which it only looks up, so a Go
// map holds it, with the key from lexStateSetKey.
type lexTableBuilder struct {
	lexicalGrammar        *LexicalGrammar
	cursor                *NfaCursor
	table                 LexTable
	stateQueue            []lexQueueEntry
	stateIDsByNfaStateSet map[string]LexStateID
	eofStateID            LexStateID
	hasEOFStateID         bool
}

// newLexTableBuilder returns a builder with an empty table.
//
// newLexTableBuilder is LexTableBuilder::new.
func newLexTableBuilder(lexicalGrammar *LexicalGrammar) *lexTableBuilder {
	return &lexTableBuilder{
		lexicalGrammar:        lexicalGrammar,
		cursor:                NewNfaCursor(&lexicalGrammar.Nfa, nil),
		stateIDsByNfaStateSet: make(map[string]LexStateID),
	}
}

// tokensLexedWithSeparators returns the tokens that a state accepts after the
// lexer advanced over characters that the threads of the token took only as
// separators, with no skip since. The content of another token made the
// lexer advance there, so the accepted token starts with those separators.
//
// tokensLexedWithSeparators is LexTableBuilder::tokens_lexed_with_separators.
func (b *lexTableBuilder) tokensLexedWithSeparators() TokenSet {
	grammar := b.lexicalGrammar
	words := (len(grammar.Variables) + 63) / 64
	stateCount := len(b.table.States)
	nfaStates := make([][]NfaStateID, stateCount)
	for key, stateID := range b.stateIDsByNfaStateSet {
		nfaStates[stateID] = lexStateSetFromKey(key)
	}

	// For each state, a bit per token that some path reaches it with: the lexer advanced over
	// characters that only the separator threads of that token took. Allocated when a bit is set.
	tokensWithSeparators := make([][]uint64, stateCount)
	var queue []int
	type tokenSeparators struct {
		token          int
		onlySeparators CharacterSet
	}
	var separatorOnlyChars []tokenSeparators
	for stateID := range b.table.States {
		state := &b.table.States[stateID]
		if !slices.ContainsFunc(state.AdvanceActions, func(a LexAdvance) bool { return a.Action.InMainToken }) {
			continue
		}
		separatorOnlyChars = separatorOnlyChars[:0]
		forEachToken(grammar, nfaStates[stateID], func(token int, tokenStates []NfaStateID) {
			if !slices.ContainsFunc(tokenStates, func(id NfaStateID) bool {
				nfaState := &grammar.Nfa.States[id]
				return nfaState.Kind == NfaAdvance && nfaState.IsSep
			}) {
				return
			}
			var separators, content CharacterSet
			for _, id := range tokenStates {
				if nfaState := &grammar.Nfa.States[id]; nfaState.Kind == NfaAdvance {
					if nfaState.IsSep {
						separators = separators.Add(nfaState.Chars)
					} else {
						content = content.Add(nfaState.Chars)
					}
				}
			}
			onlySeparators := separators.Difference(content)
			if !onlySeparators.IsEmpty() {
				separatorOnlyChars = append(separatorOnlyChars, tokenSeparators{token, onlySeparators})
			}
		})
		for _, advance := range state.AdvanceActions {
			if !advance.Action.InMainToken {
				continue
			}
			next := int(advance.Action.State)
			changed := false
			for _, ts := range separatorOnlyChars {
				if ts.onlySeparators.DoesIntersect(advance.Chars) {
					changed = insertToken(&tokensWithSeparators[next], words, ts.token) || changed
				}
			}
			if changed {
				queue = append(queue, next)
			}
		}
	}

	// A token keeps those separators along each advance after which it still has a thread.
	liveTokens := make([][]uint64, stateCount)
	hasLiveTokens := make([]bool, stateCount)
	for len(queue) > 0 {
		stateID := queue[len(queue)-1]
		queue = queue[:len(queue)-1]
		from := slices.Clone(tokensWithSeparators[stateID])
		for _, advance := range b.table.States[stateID].AdvanceActions {
			if !advance.Action.InMainToken {
				continue
			}
			next := int(advance.Action.State)
			if !hasLiveTokens[next] {
				var bits []uint64
				forEachToken(grammar, nfaStates[next], func(token int, _ []NfaStateID) {
					insertToken(&bits, words, token)
				})
				liveTokens[next], hasLiveTokens[next] = bits, true
			}
			live := liveTokens[next]
			to := &tokensWithSeparators[next]
			changed := false
			for word := range words {
				added := wordAt(from, word) & wordAt(live, word) &^ wordAt(*to, word)
				if added != 0 {
					if len(*to) < words {
						*to = append(*to, make([]uint64, words-len(*to))...)
					}
					(*to)[word] |= added
					changed = true
				}
			}
			if changed {
				queue = append(queue, next)
			}
		}
	}

	var result TokenSet
	for stateID := range b.table.States {
		state := &b.table.States[stateID]
		if !state.HasAcceptAction {
			continue
		}
		if index, ok := state.AcceptAction.TerminalIndex(); ok && containsToken(tokensWithSeparators[stateID], int(index)) {
			result.Insert(state.AcceptAction)
		}
	}
	return result
}

// lexStateSetFromKey returns the NFA states of a key of lexStateSetKey.
func lexStateSetFromKey(key string) []NfaStateID {
	states := make([]NfaStateID, 0, len(key)/4)
	for i := 0; i+4 <= len(key); i += 4 {
		states = append(states, NfaStateID(binary.LittleEndian.Uint32([]byte(key[i:i+4]))))
	}
	return states
}

// reset empties the table, the queue and the map of the builder.
//
// reset is LexTableBuilder::reset.
func (b *lexTableBuilder) reset() {
	b.table = LexTable{}
	b.stateQueue = b.stateQueue[:0]
	clear(b.stateIDsByNfaStateSet)
	b.eofStateID, b.hasEOFStateID = 0, false
}

// addStateForTokens adds the entry state for a set of tokens, and every state
// that it reaches, and returns the id of the entry state.
//
// addStateForTokens is LexTableBuilder::add_state_for_tokens.
func (b *lexTableBuilder) addStateForTokens(tokens *TokenSet) LexStateID {
	var nfaStates []NfaStateID
	for token := range tokens.All() {
		switch token.Kind() {
		case SymbolTerminal:
			nfaStates = append(nfaStates, b.lexicalGrammar.Variables[token.rawIndex()].StartState)
		case SymbolEnd:
			nfaStates = append(nfaStates, b.lexicalGrammar.EOFStartState)
		case SymbolExternal, SymbolEndOfNonTerminalExtra, SymbolNonTerminal:
			panic("generate: a lex table cannot hold an external or a non-terminal token")
		}
	}
	stateID := b.addState(nfaStates)

	for len(b.stateQueue) > 0 {
		entry := b.stateQueue[0]
		b.stateQueue = b.stateQueue[1:]
		b.populateState(entry.stateID, entry.nfaStates)
	}
	return stateID
}

// addState returns the id of the state for a set of NFA states. It adds a
// new state to the queue. It takes nfaStates, and the caller must not use it
// after.
//
// addState is LexTableBuilder::add_state. Upstream also returns whether the
// state is new, only for its debug log, so the port does not.
func (b *lexTableBuilder) addState(nfaStates []NfaStateID) LexStateID {
	b.cursor.Reset(nfaStates)
	key := lexStateSetKey(b.cursor.stateIDs)
	if id, ok := b.stateIDsByNfaStateSet[key]; ok {
		return id
	}
	stateID := uint32(len(b.table.States))
	b.table.States = append(b.table.States, LexState{})
	b.stateQueue = append(b.stateQueue, lexQueueEntry{
		stateID:   stateID,
		nfaStates: slices.Clone(b.cursor.stateIDs),
	})
	b.stateIDsByNfaStateSet[key] = stateID
	return stateID
}

// lexStateSetKey returns a string that is the same for two sets of NFA
// states exactly when they are equal, for a map key.
func lexStateSetKey(states []NfaStateID) string {
	buf := make([]byte, 0, 4*len(states))
	for _, s := range states {
		buf = binary.LittleEndian.AppendUint32(buf, uint32(s))
	}
	return string(buf)
}

// populateState sets the actions of a state of the lex table. It takes
// nfaStates, and the caller must not use it after.
//
// populateState is LexTableBuilder::populate_state.
func (b *lexTableBuilder) populateState(stateID LexStateID, nfaStates []NfaStateID) {
	b.cursor.ForceReset(nfaStates)
	eofValid := slices.ContainsFunc(b.cursor.stateIDs, b.lexicalGrammar.IsEOFNfaState)

	completionID, completionPrecedence, hasCompletion := 0, int32(0), false
	for id, prec := range b.cursor.Completions() {
		if hasCompletion && PreferToken(b.lexicalGrammar, completionPrecedence, completionID, prec, id) {
			continue
		}
		completionID, completionPrecedence, hasCompletion = id, prec, true
	}

	transitions, hasSep := b.cursor.TransitionsAndAnySep()

	// If EOF is a valid lookahead token, add a transition to the EOF state,
	// taken when `eof` is true.
	if eofValid {
		if !b.hasEOFStateID {
			b.eofStateID, b.hasEOFStateID = LexStateID(len(b.table.States)), true
			b.table.States = append(b.table.States, LexState{
				AcceptAction:    SymbolEndValue,
				HasAcceptAction: true,
			})
		}
		state := &b.table.States[stateID]
		state.EOFAction = AdvanceAction{State: b.eofStateID, InMainToken: true}
		state.HasEOFAction = true
	}

	for t := range transitions {
		transition := &transitions[t]
		if hasCompletion && !PreferTransition(b.lexicalGrammar, transition, completionID, completionPrecedence, hasSep) {
			continue
		}

		// The end of input has no characters, so a character that is not a
		// separator rules it out.
		nextNfaStates := transition.States
		if !transition.IsSeparator {
			nextNfaStates = slices.DeleteFunc(nextNfaStates, b.lexicalGrammar.IsEOFNfaState)
		}
		nextStateID := b.addState(nextNfaStates)
		state := &b.table.States[stateID]
		state.AdvanceActions = append(state.AdvanceActions, LexAdvance{
			Chars: transition.Characters,
			Action: AdvanceAction{
				State:       nextStateID,
				InMainToken: !transition.IsSeparator,
			},
		})
	}

	state := &b.table.States[stateID]
	if hasCompletion {
		state.AcceptAction = TerminalSymbol(completionID)
		state.HasAcceptAction = true
	}
}

// forEachToken calls f with each token that has a thread in states, and the
// states of that token. The NFA states of a token have consecutive ids, so
// sorted states come grouped by token.
//
// forEachToken is for_each_token.
func forEachToken(grammar *LexicalGrammar, states []NfaStateID, f func(token int, tokenStates []NfaStateID)) {
	start := 0
	for start < len(states) && !grammar.IsEOFNfaState(states[start]) {
		token := grammar.VariableIndexForNfaState(states[start])
		lastID := grammar.Variables[token].StartState
		rest := states[start:]
		end := start + sort.Search(len(rest), func(i int) bool { return rest[i] > lastID })
		f(token, states[start:end])
		start = end
	}
}

// insertToken sets the bit of token in bits, which holds a bit for each token
// in words words once any is set. It reports whether the bit was unset.
//
// insertToken is insert_token.
func insertToken(bits *[]uint64, words, token int) bool {
	if len(*bits) < words {
		*bits = append(*bits, make([]uint64, words-len(*bits))...)
	}
	bit := uint64(1) << (token % 64)
	wasUnset := (*bits)[token/64]&bit == 0
	(*bits)[token/64] |= bit
	return wasUnset
}

// containsToken reports whether the bit of token is set in bits.
//
// containsToken is contains_token.
func containsToken(bits []uint64, token int) bool {
	return wordAt(bits, token/64)&(uint64(1)<<(token%64)) != 0
}

// checkTokenConflicts reports whether terminal i conflicts with a terminal of
// a set that does not hold it, so that the two cannot share a lex state.
//
// checkTokenConflicts is check_token_conflicts.
func checkTokenConflicts(
	i int,
	setWithoutTerminal *TokenSet,
	tokenConflictMap *TokenConflictMap,
	coincidentTokenIndex *CoincidentTokenIndex,
) bool {
	wpr := tokenConflictMap.rowWords
	rowStart := i * wpr
	setBits := setWithoutTerminal.TerminalWords()

	// Does terminal i conflict with or match-prefix any terminal in the set?
	conflictRow := tokenConflictMap.conflictOrPrefixBits[rowStart : rowStart+wpr]
	for k := range min(len(conflictRow), len(setBits)) {
		if conflictRow[k]&setBits[k] != 0 {
			return true
		}
	}

	// Does terminal i overlap (in either direction) with any non-coincident
	// terminal in the set?
	overlapRow := tokenConflictMap.overlapEitherBits[rowStart : rowStart+wpr]
	coincidentRow := coincidentTokenIndex.rowBits[rowStart : rowStart+wpr]
	for k := range min(len(overlapRow), len(setBits), len(coincidentRow)) {
		if overlapRow[k]&setBits[k]&^coincidentRow[k] != 0 {
			return true
		}
	}

	return false
}

// emptyTokensPreventMerge reports whether merging other into set would
// change what the lexer returns for the parse states of set, because of a
// token that can match the empty string:
//   - set would gain such a token. The lexer accepts it before reading a
//     character, which can keep it from skipping separators or lexing the
//     other tokens of set.
//   - set has such a token and would gain End, which the lexer returns
//     instead of it at the end of input.
//   - set has such a token and would gain separators. With separators, the
//     lexer prefers that token over the other tokens of set of the same
//     precedence.
//
// emptyTokensPreventMerge is empty_tokens_prevent_merge.
func emptyTokensPreventMerge(set, other, emptyTokens, tokensAfterSeparators *TokenSet) bool {
	setWords := set.TerminalWords()
	otherWords := other.TerminalWords()
	gainsEmpty, hasEmpty := false, false
	for i, empty := range emptyTokens.TerminalWords() {
		gainsEmpty = gainsEmpty || wordAt(otherWords, i)&empty&^wordAt(setWords, i) != 0
		hasEmpty = hasEmpty || wordAt(setWords, i)&empty != 0
	}
	if gainsEmpty {
		return true
	}
	if !hasEmpty {
		return false
	}
	gainsEnd := other.Contains(SymbolEndValue) && !set.Contains(SymbolEndValue)
	gainsSeparators := hasSeparators(other, tokensAfterSeparators) &&
		!hasSeparators(set, tokensAfterSeparators)
	return gainsEnd || gainsSeparators
}

// hasSeparators reports whether the lexer can skip separators before a token
// in set.
//
// hasSeparators is has_separators.
func hasSeparators(set, tokensAfterSeparators *TokenSet) bool {
	if set.Contains(SymbolEndValue) && tokensAfterSeparators.Contains(SymbolEndValue) {
		return true
	}
	afterWords := tokensAfterSeparators.TerminalWords()
	for i, setWord := range set.TerminalWords() {
		if i >= len(afterWords) {
			break
		}
		if setWord&afterWords[i] != 0 {
			return true
		}
	}
	return false
}

// canSkipSeparators reports whether the lexer can skip a separator from
// start, which is the same as the NFA reaching the advance state of a
// separator without consuming a character. reached is scratch space.
//
// canSkipSeparators is can_skip_separators.
func canSkipSeparators(grammar *LexicalGrammar, start NfaStateID, reached *[]NfaStateID) bool {
	*reached = append((*reached)[:0], start)
	for i := 0; i < len(*reached); i++ {
		switch state := &grammar.Nfa.States[(*reached)[i]]; state.Kind {
		case NfaAdvance:
			if state.IsSep {
				return true
			}
		case NfaSplit:
			for _, next := range [2]NfaStateID{state.Left, state.Right} {
				if !slices.Contains(*reached, next) {
					*reached = append(*reached, next)
				}
			}
		case NfaAccept, NfaEndOfInput:
		}
	}
	return false
}

// mergeTokenSet adds the tokens of other to tokens and returns true, unless a
// token of one set conflicts with the other set, or a token that can match
// the empty string prevents the merge. Then it changes nothing and returns
// false.
//
// mergeTokenSet is merge_token_set.
func mergeTokenSet(
	tokens *TokenSet,
	other *TokenSet,
	emptyTokens *TokenSet,
	tokensAfterSeparators *TokenSet,
	tokenConflictMap *TokenConflictMap,
	coincidentTokenIndex *CoincidentTokenIndex,
) bool {
	if emptyTokensPreventMerge(tokens, other, emptyTokens, tokensAfterSeparators) ||
		emptyTokensPreventMerge(other, tokens, emptyTokens, tokensAfterSeparators) {
		return false
	}

	for index := range tokens.Terminals() {
		if !other.ContainsTerminal(int(index)) &&
			checkTokenConflicts(int(index), other, tokenConflictMap, coincidentTokenIndex) {
			return false
		}
	}

	for index := range other.Terminals() {
		if !tokens.ContainsTerminal(int(index)) &&
			checkTokenConflicts(int(index), tokens, tokenConflictMap, coincidentTokenIndex) {
			return false
		}
	}

	tokens.InsertAll(other)
	return true
}

// minimizeLexTable merges the states of a lex table that behave the same,
// and updates the lex states of the parse table.
//
// minimizeLexTable is minimize_lex_table. Upstream groups the states in an
// FxHashMap and then sorts the groups, so the order of the map does not reach
// the result. Each group is a list of state ids in increasing order, and no
// id is in two groups, so the first ids of the groups differ. The sort is
// therefore a total order, and the port gets the same order from a Go map.
func minimizeLexTable(table *LexTable, parseTable *ParseTable) {
	// Initially group the states by their accept action and their valid
	// lookahead characters.
	stateIDsBySignature := make(map[string][]uint32)
	for i := range table.States {
		key := lexStateSignature(i == 0, &table.States[i])
		stateIDsBySignature[key] = append(stateIDsBySignature[key], uint32(i))
	}
	stateIDsByGroupID := make([][]uint32, 0, len(stateIDsBySignature))
	for _, ids := range stateIDsBySignature {
		stateIDsByGroupID = append(stateIDsByGroupID, ids)
	}
	slices.SortFunc(stateIDsByGroupID, slices.Compare)
	errorGroupIndex := slices.IndexFunc(stateIDsByGroupID, func(g []uint32) bool { return slices.Contains(g, 0) })
	if errorGroupIndex < 0 {
		panic("generate: the lex table has no state 0")
	}
	stateIDsByGroupID[errorGroupIndex], stateIDsByGroupID[0] = stateIDsByGroupID[0], stateIDsByGroupID[errorGroupIndex]

	groupIDsByStateID := make([]uint32, len(table.States))
	for groupID, stateIDs := range stateIDsByGroupID {
		for _, stateID := range stateIDs {
			groupIDsByStateID[stateID] = uint32(groupID)
		}
	}

	for SplitStateIDGroups(table.States, &stateIDsByGroupID, groupIDsByStateID, 1, lexStateSplit{}) {
	}

	newStates := make([]LexState, 0, len(stateIDsByGroupID))
	for _, stateIDs := range stateIDsByGroupID {
		newState := table.States[stateIDs[0]]
		table.States[stateIDs[0]] = LexState{}

		for a := range newState.AdvanceActions {
			action := &newState.AdvanceActions[a].Action
			action.State = groupIDsByStateID[action.State]
		}
		if newState.HasEOFAction {
			newState.EOFAction.State = groupIDsByStateID[newState.EOFAction.State]
		}
		newStates = append(newStates, newState)
	}

	for i := range parseTable.States {
		state := &parseTable.States[i]
		state.LexStateID = groupIDsByStateID[state.LexStateID]
	}

	table.States = newStates
}

// lexStateSignature returns a string that is the same for two states exactly
// when their signatures are equal, for a map key. The signature is whether
// the state is state 0, the accept action, whether the state has an action
// at the end of the input, and the characters of each advance action with
// whether the action is in the main token.
//
// lexStateSignature is the tuple that minimize_lex_table groups the states
// by.
func lexStateSignature(isFirst bool, state *LexState) string {
	buf := []byte{byte(boolWord(isFirst)), byte(boolWord(state.HasAcceptAction))}
	if state.HasAcceptAction {
		buf = binary.LittleEndian.AppendUint64(buf, state.AcceptAction.packedKey())
	}
	buf = append(buf, byte(boolWord(state.HasEOFAction)))
	for _, advance := range state.AdvanceActions {
		buf = binary.LittleEndian.AppendUint32(buf, uint32(len(advance.Chars.ranges)))
		for _, r := range advance.Chars.ranges {
			buf = binary.LittleEndian.AppendUint32(buf, r.start)
			buf = binary.LittleEndian.AppendUint32(buf, r.end)
		}
		buf = append(buf, byte(boolWord(advance.Action.InMainToken)))
	}
	return string(buf)
}

// lexStateSplit separates the lex states whose advance actions lead to
// different groups.
//
// lexStateSplit is LexStateSplit.
type lexStateSplit struct{}

// ShouldSplit calls lexStatesDiffer.
//
// ShouldSplit is the should_split of LexStateSplit.
func (lexStateSplit) ShouldSplit(left, right *LexState, groupIDsByStateID []LexStateID) bool {
	return lexStatesDiffer(left, right, groupIDsByStateID)
}

// Signature returns false, because the lexer sorts no states into classes.
//
// Signature is the default signature of SplitCriterion.
func (lexStateSplit) Signature(*LexState, []LexStateID) (uint64, bool) {
	return 0, false
}

// Equivalent returns false.
//
// Equivalent is the default equivalent of SplitCriterion.
func (lexStateSplit) Equivalent(_, _ *LexState, _ []LexStateID) bool {
	return false
}

// StartGroup does nothing.
//
// StartGroup is the default start_group of SplitCriterion.
func (lexStateSplit) StartGroup() {}

// CompatibleWithAll returns true. The states of a group have the same
// advance actions apart from the states they lead to, so states that do not
// need to be split lead to the same groups. Every kept state leads to the
// same groups as the first one, and state was just found to as well.
//
// CompatibleWithAll is the compatible_with_all of LexStateSplit.
func (lexStateSplit) CompatibleWithAll(*LexState, []uint32, []LexStateID) bool {
	return true
}

// lexStatesDiffer reports whether two states of a group move to different
// groups on the same advance action.
//
// lexStatesDiffer is lex_states_differ.
func lexStatesDiffer(left, right *LexState, groupIDsByStateID []LexStateID) bool {
	for k := range min(len(left.AdvanceActions), len(right.AdvanceActions)) {
		if groupIDsByStateID[left.AdvanceActions[k].Action.State] !=
			groupIDsByStateID[right.AdvanceActions[k].Action.State] {
			return true
		}
	}
	return false
}

// lexSortStates sorts the states of a lex table after state 0, and updates
// the references to them.
//
// lexSortStates is sort_states. Upstream sorts with a stable sort, as the
// port does.
func lexSortStates(table *LexTable, parseTable *ParseTable) {
	// Get a mapping of old state index -> new_state_index
	oldIDsByNewID := make([]int, len(table.States))
	for i := range oldIDsByNewID {
		oldIDsByNewID[i] = i
	}
	if len(oldIDsByNewID) > 1 {
		slices.SortStableFunc(oldIDsByNewID[1:], func(a, b int) int {
			return CompareLexState(&table.States[a], &table.States[b])
		})
	}

	// Get the inverse mapping
	newIDsByOldID := make([]uint32, len(oldIDsByNewID))
	for id, oldID := range oldIDsByNewID {
		newIDsByOldID[oldID] = uint32(id)
	}

	// Reorder the parse states and update their references to reflect the
	// new ordering.
	newStates := make([]LexState, 0, len(oldIDsByNewID))
	for _, oldID := range oldIDsByNewID {
		state := table.States[oldID]
		table.States[oldID] = LexState{}
		for a := range state.AdvanceActions {
			action := &state.AdvanceActions[a].Action
			action.State = newIDsByOldID[action.State]
		}
		if state.HasEOFAction {
			state.EOFAction.State = newIDsByOldID[state.EOFAction.State]
		}
		newStates = append(newStates, state)
	}
	table.States = newStates

	// Update the parse table's lex state references
	for i := range parseTable.States {
		state := &parseTable.States[i]
		state.LexStateID = newIDsByOldID[state.LexStateID]
	}
}
