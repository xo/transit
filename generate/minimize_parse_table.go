package generate

import (
	"encoding/binary"
	"math"
	"math/bits"
	"slices"
	"strconv"
)

// This file ports crates/generate/src/build_tables/minimize_parse_table.rs:
// the steps that make the parse table smaller after it is built. They merge
// the states that are compatible, skip the states that only reduce a unit
// rule, remove the states that nothing uses, and order the states by size.
//
// Upstream writes log lines with debug! when two groups of states cannot
// merge. The methods log_token_conflict, log_conflict, their cold forms,
// TakeableTokens::conflict, Minimizer::symbol_name and the enum Conflict
// exist only for those lines. The generator has no logger yet, so the port
// leaves them out, as build_tables.go does. actionListsConflict returns the
// Option<Conflict> of upstream as a bool, which is true for Some.
//
// The last part of the file ports the unstable sort of the Rust standard
// library, for the one sort of this file where two elements that compare
// equal can reach the output.

// MinimizeParseTable makes the parse table smaller. When optimizations holds
// OptLevelMergeStates, it merges the states that are compatible. Then it
// skips the states that only reduce a unit rule, removes the states that no
// state refers to, and orders the states by descending size. tokenConflictMap
// and keywords are used only to merge states.
//
// MinimizeParseTable is minimize_parse_table.
func MinimizeParseTable(
	parseTable *ParseTable,
	syntaxGrammar *SyntaxGrammar,
	lexicalGrammar *LexicalGrammar,
	simpleAliases AliasMap,
	tokenConflictMap *TokenConflictMap,
	keywords *TokenSet,
	strPool *StrPool,
	optimizations OptLevel,
) {
	m := &minimizer{
		parseTable:       parseTable,
		syntaxGrammar:    syntaxGrammar,
		lexicalGrammar:   lexicalGrammar,
		indexer:          newSymbolIndexer(syntaxGrammar, lexicalGrammar),
		tokenConflictMap: tokenConflictMap,
		keywords:         keywords,
		simpleAliases:    simpleAliases,
		strPool:          strPool,
	}
	for i := range syntaxGrammar.ReservedWordSets {
		if !syntaxGrammar.ReservedWordSets[i].IsEmpty() {
			m.hasReservedWords = true
			break
		}
	}
	if optimizations.Contains(OptLevelMergeStates) {
		m.mergeCompatibleStates()
	}
	m.removeUnitReductions()
	m.removeUnusedStates()
	m.reorderStatesByDescendingSize()
}

// minimizeTokenSetID is the id of a set in minimizeTokenSets.
//
// minimizeTokenSetID is TokenSetId.
type minimizeTokenSetID uint32

// minimizeTokenSets holds sets of tokens, as bit sets by symbolIndexer.index.
// Each distinct set is stored once, under an id.
//
// minimizeTokenSets is TokenSets. Upstream finds the id of a set in a
// HashTable. The Go form finds it in a map from the bytes of the set, which
// it only looks up.
type minimizeTokenSets struct {
	// words is how many uint64s each set has.
	words int
	// sets holds the distinct sets, words each, by id.
	sets []uint64
	// setIDs holds the id of each set in sets.
	setIDs map[string]minimizeTokenSetID
	// key is scratch for the key of a set in setIDs.
	key []byte
}

// newMinimizeTokenSets returns an empty store of sets of words uint64s.
//
// newMinimizeTokenSets is TokenSets::new.
func newMinimizeTokenSets(words int) minimizeTokenSets {
	return minimizeTokenSets{
		words:  words,
		setIDs: make(map[string]minimizeTokenSetID),
	}
}

// get returns the set with an id.
//
// get is TokenSets::get, and TokenSets::slice.
func (s *minimizeTokenSets) get(id minimizeTokenSetID) []uint64 {
	start := int(id) * s.words
	return s.sets[start : start+s.words : start+s.words]
}

// intern returns the id of a set, and adds the set if it is new.
//
// intern is TokenSets::intern.
func (s *minimizeTokenSets) intern(set []uint64) minimizeTokenSetID {
	s.key = s.key[:0]
	for _, word := range set {
		s.key = binary.LittleEndian.AppendUint64(s.key, word)
	}
	if id, ok := s.setIDs[string(s.key)]; ok {
		return id
	}
	id := minimizeTokenSetID(len(s.sets) / s.words)
	s.sets = append(s.sets, set...)
	s.setIDs[string(s.key)] = id
	return id
}

// reintern returns the id of a set that started out as the set with an id:
// that id when the set did not change.
//
// reintern is TokenSets::reintern.
func (s *minimizeTokenSets) reintern(id minimizeTokenSetID, set []uint64) minimizeTokenSetID {
	if slices.Equal(s.get(id), set) {
		return id
	}
	return s.intern(set)
}

// minimizeSetBit adds index to a bit set.
//
// minimizeSetBit is TokenSets::set_bit.
func minimizeSetBit(set []uint64, index int) {
	set[index/64] |= 1 << (index % 64)
}

// minimizeHasBit reports whether a bit set holds index.
//
// minimizeHasBit is TokenSets::has_bit.
func minimizeHasBit(set []uint64, index int) bool {
	return set[index/64]&(1<<(index%64)) != 0
}

// minimizeIsSubset reports whether set is a subset of superset.
//
// minimizeIsSubset is TokenSets::is_subset.
func minimizeIsSubset(set, superset []uint64) bool {
	for i, word := range set {
		if word&^superset[i] != 0 {
			return false
		}
	}
	return true
}

// minimizeTakeableTokens holds what decides the tokens that can be added to
// each state, as bit sets by symbolIndexer.index.
//
// A token can be added to a state unless:
//
//   - it is an external token, which changes what the external scanner is
//     told is valid, or SymbolEndOfNonTerminalExtra, which stops the state
//     from lexing.
//   - it is both internal and external: having it tells the external scanner
//     that its external twin is valid.
//   - it conflicts lexically with one of the terminals of the state. A
//     keyword does not conflict with the word token, nor the word token with
//     a keyword. SymbolEnd is checked with the conflicts of terminal 0, but
//     only in a grammar with a null character (see
//     LexicalGrammar.HasNullCharacter).
//
// None of these apply to a token that the state already has, and the last
// does not apply to a token that the state reserves.
//
// minimizeTakeableTokens is TakeableTokens.
type minimizeTakeableTokens struct {
	// words is how many uint64s each set has.
	words int
	// unconditional holds the tokens that are blocked in every state,
	// whatever its terminals, even where it reserves them: the external
	// tokens, SymbolEndOfNonTerminalExtra, and the tokens that are both
	// internal and external.
	unconditional []uint64
	// blockedByTerminal holds, by terminal index, the tokens that cannot be
	// added to a state with that terminal.
	blockedByTerminal []uint64
}

// newMinimizeTakeableTokens returns the takeable tokens of a minimizer.
//
// newMinimizeTakeableTokens is TakeableTokens::new.
func newMinimizeTakeableTokens(m *minimizer) minimizeTakeableTokens {
	indexer := m.indexer
	words := (int(indexer.tokenCount()) + 63) / 64
	nTerminals := len(m.lexicalGrammar.Variables)
	wordToken, hasWordToken := 0, false
	if m.syntaxGrammar.HasWordToken {
		if index, ok := m.syntaxGrammar.WordToken.TerminalIndex(); ok {
			wordToken, hasWordToken = int(index), true
		}
	}
	isKeyword := func(index int) bool { return m.keywords.Contains(TerminalSymbol(index)) }
	// Whether a keyword is checked against the word token, or the word token against a
	// keyword. Their conflicts are expected and handled by keyword extraction.
	isKeywordPair := func(newToken, existing int) bool {
		return hasWordToken &&
			((existing == wordToken && isKeyword(newToken)) || (newToken == wordToken && isKeyword(existing)))
	}

	blockedByTerminal := make([]uint64, nTerminals*words)
	for existing := range nTerminals {
		row := blockedByTerminal[existing*words : (existing+1)*words]
		for newToken := range nTerminals {
			if m.tokenConflictMap.DoesConflict(newToken, existing) && !isKeywordPair(newToken, existing) {
				minimizeSetBit(row, indexer.index(TerminalSymbol(newToken)))
			}
		}
		// TODO: During the 0.29 release cycle, once no token can match the end of input (see
		// `ADVANCE_MAP` in `render.rs`), `End` conflicts with nothing: remove this check and
		// its mention in `TakeableTokens`'s doc comment.
		if m.lexicalGrammar.HasNullCharacter && m.tokenConflictMap.DoesConflict(0, existing) {
			minimizeSetBit(row, indexer.index(SymbolEndValue))
		}
	}

	// The external tokens take the first positions (see `SymbolIndexer`), so their bits are
	// the low `external_count` bits.
	externalCount := len(m.syntaxGrammar.ExternalTokens)
	unconditional := make([]uint64, words)
	for i := range externalCount / 64 {
		unconditional[i] = math.MaxUint64
	}
	if externalCount%64 != 0 {
		unconditional[externalCount/64] |= 1<<(externalCount%64) - 1
	}
	minimizeSetBit(unconditional, indexer.index(SymbolEndOfNonTerminalExtraValue))
	for i := range m.syntaxGrammar.ExternalTokens {
		external := &m.syntaxGrammar.ExternalTokens[i]
		if !external.HasCorrespondingInternalToken {
			continue
		}
		if _, ok := external.CorrespondingInternalToken.TerminalIndex(); ok {
			minimizeSetBit(unconditional, indexer.index(external.CorrespondingInternalToken))
		}
	}

	return minimizeTakeableTokens{
		words:             words,
		unconditional:     unconditional,
		blockedByTerminal: blockedByTerminal,
	}
}

// compute writes to set the tokens that can be added to a state, or that it
// has.
//
// compute is TakeableTokens::compute.
func (t *minimizeTakeableTokens) compute(m *minimizer, symbolLists *SymbolListPool, state *ParseState, set []uint64) {
	indexer := m.indexer
	words := t.words
	// Collect the tokens that can't be added, then flip.
	copy(set, t.unconditional)
	for _, symbol := range state.TerminalEntries.Keys(symbolLists) {
		index, ok := symbol.TerminalIndex()
		if !ok {
			continue
		}
		start := int(index) * words
		for i, blocked := range t.blockedByTerminal[start : start+words] {
			set[i] |= blocked
		}
	}
	for symbol := range state.ReservedWords.All() {
		position := indexer.index(symbol)
		if !minimizeHasBit(t.unconditional, position) {
			set[position/64] &^= 1 << (position % 64)
		}
	}
	for i := range set {
		set[i] = ^set[i]
	}
	for _, symbol := range state.TerminalEntries.Keys(symbolLists) {
		minimizeSetBit(set, indexer.index(symbol))
	}
	// Clear the bits past the last token.
	if tokenCount := int(indexer.tokenCount()); tokenCount%64 != 0 {
		set[words-1] &= 1<<(tokenCount%64) - 1
	}
}

// minimizeWordSetIDs holds the reserved and the allowed words of a group, as
// sets in minimizeTokenSets. See minimizeStateMerger.reservedIDs.
//
// minimizeWordSetIDs is WordSetIds.
type minimizeWordSetIDs struct {
	// reserved holds the words that some state of the group reserves without
	// having an entry for them.
	reserved minimizeTokenSetID
	// allowed holds the words that each state that accepts the word token
	// reserves or has an entry for. A state that does not accept it allows
	// every word.
	allowed minimizeTokenSetID
}

// minimizeStatePair is a pair of states.
//
// minimizeStatePair is (ParseStateId, ParseStateId).
type minimizeStatePair [2]ParseStateID

// minimizeStateMerger merges compatible states, bottom-up.
//
// Each state starts in a group of its own. For each core in turn, each of
// its groups is merged into the first earlier group of that core that it is
// compatible with. Merging two groups also merges the groups that they shift
// or go to on each symbol they share, recursively, so a merge only happens
// if all of those pairs are compatible too.
//
// Two groups are compatible if they:
//
//   - agree on each token they share (apart from shift targets)
//   - can each take the tokens that only the other has
//   - don't reserve a word that the other accepts as an identifier (see
//     reservedIDs).
//
// minimizeStateMerger is StateMerger. Upstream holds the sets of the pairs in
// an FxHashSet and the ids of the sets of each state in a HashTable, which it
// only looks up, so the Go form uses maps.
type minimizeStateMerger struct {
	minimizer *minimizer
	// symbolLists holds the symbols of the terminal entries of the parse
	// table.
	symbolLists *SymbolListPool
	// states holds the states of the parse table. A root's entries are its
	// group's: the entries of all of its states, sorted by symbol. A state
	// whose group has merged into another has no entries left.
	//
	// Where several of a group's states have an entry for a symbol, the group keeps the one
	// that was already in the root's list. The others can only differ in the states they shift
	// or go to, which have been merged into the same groups, so they all become the same entry
	// once mergeCompatibleStates replaces states with groups. Their `reusable` flags can't
	// differ either, as `mark_fragile_tokens` only clears them after minimization.
	states []ParseState
	// parents holds the parent of each state in its group, by state id. A
	// group's root is its own parent, and is the group's lowest state.
	parents []ParseStateID

	// takeableIDs holds, for each root, the id in sets of the tokens that
	// every state in its group has or can take.
	takeableIDs []minimizeTokenSetID
	// tokenIDs holds, for each root, the id in sets of the tokens that some
	// state in its group has.
	tokenIDs []minimizeTokenSetID
	sets     minimizeTokenSets
	takeable minimizeTakeableTokens

	// reservedIDs holds, for each root, if the grammar has reserved words and
	// a word token: the reserved and the allowed words of its group.
	//
	// Two states can't merge if one accepts the word token and the other reserves a word that
	// neither has an entry for and the first doesn't reserve (`reserved_words_conflict`). Over
	// groups, that's when one group's reserved words aren't all allowed by the other.
	reservedIDs []minimizeWordSetIDs

	// incompatible holds the pairs of roots, lowest first, whose groups were
	// found not to merge by comparing their actions. Groups that can't merge still can't
	// once either has grown, so these are skipped from then on. Failures that bitsets show
	// cheaply aren't remembered.
	incompatible map[minimizeStatePair]struct{}

	// pending is scratch for tryMerge: the pairs of states whose groups must
	// still be merged.
	pending []minimizeStatePair
	// tentativeParents is scratch for tryMerge, by state id: the root that
	// each root has been merged into so far, or itself.
	tentativeParents []ParseStateID
	// tentativeNext is scratch for tryMerge, by state id: the next root in
	// the tentative group of each root, which is a circular list.
	tentativeNext []ParseStateID
	// touched is scratch for tryMerge: the roots whose tentative entries have
	// been set.
	touched []ParseStateID
	// terminalScratch and nonterminalScratch are scratch for
	// commitTentativeMerges: the entries that a group gains from another.
	terminalScratch    []parseStateEntry[ActionListID]
	nonterminalScratch []parseStateEntry[GotoAction]
	// setScratch is scratch for commitTentativeMerges: the sets it builds
	// for a merged group before it interns them, words each, one after
	// another: the tokens that every state in the group can take, the tokens
	// that some state has, and its reserved and allowed words.
	setScratch []uint64
}

// minimizeStateTokenIDs holds the ids of the sets of a state: the tokens
// that it can take, the tokens that it has, and its reserved and allowed
// words, when hasWordIDs is true.
//
// minimizeStateTokenIDs is (TokenSetId, TokenSetId, Option<WordSetIds>).
type minimizeStateTokenIDs struct {
	takeable   minimizeTokenSetID
	tokens     minimizeTokenSetID
	wordIDs    minimizeWordSetIDs
	hasWordIDs bool
}

// newMinimizeStateMerger returns the merger of the states of a minimizer.
//
// newMinimizeStateMerger is StateMerger::new.
func newMinimizeStateMerger(m *minimizer, states []ParseState, symbolLists *SymbolListPool) *minimizeStateMerger {
	takeable := newMinimizeTakeableTokens(m)
	sets := newMinimizeTokenSets(takeable.words)
	// States with the same tokens and reserved words can take the same tokens.
	idsByTokens := make(map[string]minimizeStateTokenIDs)
	wordToken := m.syntaxGrammar.WordToken
	hasWordToken := m.syntaxGrammar.HasWordToken && m.hasReservedWords
	// Every word, for a state that doesn't accept the word token. Its bits past the last token
	// are set too, which is harmless: it's only ever intersected or tested as a superset.
	allWords := make([]uint64, sets.words)
	for i := range allWords {
		allWords[i] = math.MaxUint64
	}
	allWordsID := sets.intern(allWords)
	// tokensKey stands in for the hash_tokens and the same_tokens of
	// upstream: the id of the symbols of the terminal entries of a state, and
	// its reserved words.
	var key []byte
	tokensKey := func(state *ParseState) string {
		key = binary.LittleEndian.AppendUint32(key[:0], uint32(state.TerminalEntries.Symbols()))
		return string(key) + state.ReservedWords.Key()
	}
	stateCount := len(states)
	set := make([]uint64, sets.words)
	tokens := make([]uint64, sets.words)
	takeableIDs := make([]minimizeTokenSetID, 0, stateCount)
	tokenIDs := make([]minimizeTokenSetID, 0, stateCount)
	var reservedIDs []minimizeWordSetIDs
	for i := range states {
		state := &states[i]
		stateKey := tokensKey(state)
		ids, ok := idsByTokens[stateKey]
		if !ok {
			takeable.compute(m, symbolLists, state, set)
			ids.takeable = sets.intern(set)
			clear(tokens)
			for _, symbol := range state.TerminalEntries.Keys(symbolLists) {
				minimizeSetBit(tokens, m.indexer.index(symbol))
			}
			ids.tokens = sets.intern(tokens)
			if hasWordToken {
				clear(set)
				for word := range state.ReservedWords.All() {
					minimizeSetBit(set, m.indexer.index(word))
				}
				allowed := allWordsID
				if state.TerminalEntries.ContainsKey(symbolLists, wordToken) {
					allowedSet := make([]uint64, len(set))
					for i, word := range set {
						allowedSet[i] = word | tokens[i]
					}
					allowed = sets.intern(allowedSet)
				}
				for i, token := range tokens {
					set[i] &^= token
				}
				ids.wordIDs = minimizeWordSetIDs{
					reserved: sets.intern(set),
					allowed:  allowed,
				}
				ids.hasWordIDs = true
			}
			idsByTokens[stateKey] = ids
		}
		takeableIDs = append(takeableIDs, ids.takeable)
		tokenIDs = append(tokenIDs, ids.tokens)
		if ids.hasWordIDs {
			reservedIDs = append(reservedIDs, ids.wordIDs)
		}
	}

	identity := func() []ParseStateID {
		ids := make([]ParseStateID, stateCount)
		for i := range ids {
			ids[i] = ParseStateID(i)
		}
		return ids
	}
	return &minimizeStateMerger{
		minimizer:        m,
		symbolLists:      symbolLists,
		states:           states,
		parents:          identity(),
		takeableIDs:      takeableIDs,
		tokenIDs:         tokenIDs,
		sets:             sets,
		takeable:         takeable,
		reservedIDs:      reservedIDs,
		incompatible:     make(map[minimizeStatePair]struct{}),
		tentativeParents: identity(),
		tentativeNext:    identity(),
	}
}

// merge merges the states, and returns the states of each group in the
// order of their lowest state, and the group of each state.
//
// merge is StateMerger::merge.
func (p *minimizeStateMerger) merge() ([][]ParseStateID, []ParseStateID) {
	stateCount := len(p.states)
	if stateCount == 0 {
		// Upstream unwraps the maximum of the core ids here.
		panic("generate: the parse table has no states")
	}
	var maxCoreID uint32
	for i := range p.states {
		maxCoreID = max(maxCoreID, p.states[i].CoreID)
	}
	stateIDsByCore := make([][]ParseStateID, 1+int(maxCoreID))
	for i := range p.states {
		state := &p.states[i]
		stateIDsByCore[state.CoreID] = append(stateIDsByCore[state.CoreID], state.ID)
	}

	// The roots of the current core's groups so far, lowest first.
	var kept []ParseStateID
	for _, stateIDs := range stateIDsByCore {
		kept = kept[:0]
		for _, stateID := range stateIDs {
			// A merge can join two of the core's groups, leaving the higher root behind.
			kept = slices.DeleteFunc(kept, func(keptRoot ParseStateID) bool {
				return p.parents[keptRoot] != keptRoot
			})
			// The state may already be in one of the core's groups, merged as the successor
			// of an earlier state.
			root := p.findRoot(stateID)
			if slices.Contains(kept, root) {
				continue
			}
			merged := false
			for _, keptRoot := range kept {
				if p.tryMerge(keptRoot, root) {
					merged = true
					break
				}
			}
			if !merged {
				kept = append(kept, root)
			}
		}
	}

	var stateIDsByGroupID [][]ParseStateID
	groupIDsByStateID := make([]ParseStateID, 0, stateCount)
	for stateID := range ParseStateID(stateCount) {
		root := p.findRoot(stateID)
		var groupID ParseStateID
		if root == stateID {
			stateIDsByGroupID = append(stateIDsByGroupID, nil)
			groupID = ParseStateID(len(stateIDsByGroupID) - 1)
		} else {
			// INVARIANT: a root is its group's lowest state, so it already has a group id.
			groupID = groupIDsByStateID[root]
		}
		stateIDsByGroupID[groupID] = append(stateIDsByGroupID[groupID], stateID)
		groupIDsByStateID = append(groupIDsByStateID, groupID)
	}
	return stateIDsByGroupID, groupIDsByStateID
}

// findRoot returns the root of the group of a state.
//
// findRoot is StateMerger::find_root.
func (p *minimizeStateMerger) findRoot(stateID ParseStateID) ParseStateID {
	for {
		parent := p.parents[stateID]
		if parent == stateID {
			return stateID
		}
		// Point the state at its grandparent, to shorten later searches.
		grandparent := p.parents[parent]
		p.parents[stateID] = grandparent
		stateID = grandparent
	}
}

// root returns the root of the group of a state, without shortening the
// path.
//
// root is StateMerger::root.
func (p *minimizeStateMerger) root(stateID ParseStateID) ParseStateID {
	for p.parents[stateID] != stateID {
		stateID = p.parents[stateID]
	}
	return stateID
}

// canTakeTokens reports whether the groups of root1 and root2 can each take
// the tokens that only the other has.
//
// canTakeTokens is StateMerger::can_take_tokens.
func (p *minimizeStateMerger) canTakeTokens(root1, root2 ParseStateID) bool {
	takes := func(root, other ParseStateID) bool {
		return minimizeIsSubset(p.sets.get(p.tokenIDs[root]), p.sets.get(p.takeableIDs[other]))
	}
	return takes(root1, root2) && takes(root2, root1)
}

// reservedWordsConflict reports whether merging the groups of root1 and
// root2 would reserve a word that one of their states accepts as an
// identifier. See reservedIDs.
//
// reservedWordsConflict is StateMerger::reserved_words_conflict.
func (p *minimizeStateMerger) reservedWordsConflict(root1, root2 ParseStateID) bool {
	forbids := func(root, other ParseStateID) bool {
		reserved := p.reservedIDs[root].reserved
		allowed := p.reservedIDs[other].allowed
		return !minimizeIsSubset(p.sets.get(reserved), p.sets.get(allowed))
	}
	return forbids(root1, root2) || forbids(root2, root1)
}

// pushPending queues the groups of state1 and state2 to be merged, unless
// they can be seen not to merge already: a check is cheaper here than after
// the rest of the merge. It returns false when they cannot merge.
//
// pushPending is StateMerger::push_pending.
func (p *minimizeStateMerger) pushPending(state1, state2 ParseStateID, pending *[]minimizeStatePair) bool {
	root1, root2 := p.root(state1), p.root(state2)
	if root1 == root2 {
		return true
	}
	if _, ok := p.incompatible[minimizeOrdered(root1, root2)]; ok || !p.canTakeTokens(root1, root2) {
		return false
	}
	*pending = append(*pending, minimizeStatePair{state1, state2})
	return true
}

// findTentativeRoot returns the root of the group of a state, with the
// merges that tryMerge has made so far.
//
// findTentativeRoot is StateMerger::find_tentative_root.
func (p *minimizeStateMerger) findTentativeRoot(stateID ParseStateID) ParseStateID {
	root := p.findRoot(stateID)
	for p.tentativeParents[root] != root {
		root = p.tentativeParents[root]
	}
	return root
}

// terminalEntries returns the terminal entries of the group of a root.
//
// terminalEntries is StateMerger::terminal_entries.
func (p *minimizeStateMerger) terminalEntries(root ParseStateID) *TerminalEntries {
	return &p.states[root].TerminalEntries
}

// nonterminalEntries returns the non-terminal entries of the group of a
// root.
//
// nonterminalEntries is StateMerger::nonterminal_entries.
func (p *minimizeStateMerger) nonterminalEntries(root ParseStateID) []parseStateEntry[GotoAction] {
	return p.states[root].NonterminalEntries.asSlice()
}

// tryMerge merges the groups of the roots root1 and root2, and the groups
// that their shared symbols lead to, recursively, if they are all
// compatible. It reports whether they were.
//
// tryMerge is StateMerger::try_merge.
func (p *minimizeStateMerger) tryMerge(root1, root2 ParseStateID) bool {
	// Most attempts fail on the groups' own tokens; check those before setting anything up.
	if _, ok := p.incompatible[minimizeOrdered(root1, root2)]; ok || !p.canTakeTokens(root1, root2) {
		return false
	}
	pending := p.pending
	p.pending = nil
	pending = append(pending, minimizeStatePair{root1, root2})
	compatible := true

pending:
	for len(pending) > 0 {
		pair := pending[len(pending)-1]
		pending = pending[:len(pending)-1]
		tentativeRoot1 := p.findTentativeRoot(pair[0])
		tentativeRoot2 := p.findTentativeRoot(pair[1])
		if tentativeRoot1 == tentativeRoot2 {
			continue
		}
		// The first pair was checked for tokens before this loop, and each later one before
		// `push_pending` pushed it. Where both sides are single groups, that's the pair
		// `compatible` compares.
		tokensChecked := p.tentativeNext[tentativeRoot1] == tentativeRoot1 &&
			p.tentativeNext[tentativeRoot2] == tentativeRoot2
		// Compatibility isn't transitive, so each group must be compatible with each group
		// it joins.
		root1 := tentativeRoot1
		for {
			root2 := tentativeRoot2
			for {
				pair := minimizeOrdered(root1, root2)
				if _, ok := p.incompatible[pair]; ok {
					compatible = false
					break pending
				}
				switch p.compatible(root1, root2, tokensChecked, &pending) {
				case minimizeCompatible:
				case minimizeIncompatibleCheaply:
					compatible = false
					break pending
				case minimizeIncompatibleCostly:
					p.incompatible[pair] = struct{}{}
					compatible = false
					break pending
				}
				root2 = p.tentativeNext[root2]
				if root2 == tentativeRoot2 {
					break
				}
			}
			root1 = p.tentativeNext[root1]
			if root1 == tentativeRoot1 {
				break
			}
		}
		ordered := minimizeOrdered(tentativeRoot1, tentativeRoot2)
		root, other := ordered[0], ordered[1]
		p.tentativeParents[other] = root
		// Join the two circular lists.
		p.tentativeNext[root], p.tentativeNext[other] = p.tentativeNext[other], p.tentativeNext[root]
		p.touched = append(p.touched, root, other)
	}
	if compatible {
		p.commitTentativeMerges()
	}
	for _, root := range p.touched {
		p.tentativeParents[root] = root
		p.tentativeNext[root] = root
	}
	p.touched = p.touched[:0]
	p.pending = pending[:0]
	return compatible
}

// commitTentativeMerges makes the merges that tryMerge found.
//
// commitTentativeMerges is StateMerger::commit_tentative_merges.
func (p *minimizeStateMerger) commitTentativeMerges() {
	words := p.sets.words
	if cap(p.setScratch) < 4*words {
		p.setScratch = make([]uint64, 4*words)
	}
	setScratch := p.setScratch[:4*words]
	takeable := setScratch[:words]
	tokens := setScratch[words : 2*words]
	reserved := setScratch[2*words : 3*words]
	allowed := setScratch[3*words:]
	indexer := p.minimizer.indexer
	for i := range len(p.touched) {
		root := p.touched[i]
		// skip roots that a later union placed under a lower one
		if p.tentativeParents[root] != root ||
			// and roots that were already committed
			p.tentativeNext[root] == root {
			continue
		}
		terminalEntries := p.states[root].TerminalEntries
		p.states[root].TerminalEntries = TerminalEntries{}
		nonterminalEntries := p.states[root].NonterminalEntries
		p.states[root].NonterminalEntries = NonterminalEntries{}
		copy(takeable, p.sets.get(p.takeableIDs[root]))
		copy(tokens, p.sets.get(p.tokenIDs[root]))
		if int(root) < len(p.reservedIDs) {
			copy(reserved, p.sets.get(p.reservedIDs[root].reserved))
			copy(allowed, p.sets.get(p.reservedIDs[root].allowed))
		}
		// Collect the new terminal entries from every member of the group.
		p.terminalScratch = p.terminalScratch[:0]
		other := p.tentativeNext[root]
		for other != root {
			otherTokens := p.sets.get(p.tokenIDs[other])
			otherEntries := p.terminalEntries(other)
			otherSymbols := otherEntries.Keys(p.symbolLists)
			for index, word := range tokens {
				wordBits := otherTokens[index] &^ word
				for wordBits != 0 {
					position := index*64 + bits.TrailingZeros64(wordBits)
					wordBits &= wordBits - 1
					symbol := indexer.symbol(position)
					entry, found := slices.BinarySearchFunc(otherSymbols, symbol, CompareSymbol)
					if !found {
						// INVARIANT: the other group has an entry for each of its tokens.
						panic("generate: a group has no entry for one of its tokens")
					}
					p.terminalScratch = append(p.terminalScratch, parseStateEntry[ActionListID]{
						symbol: symbol,
						value:  otherEntries.IDs()[entry],
					})
				}
			}
			nonterminalEntries.mergeSorted(p.nonterminalEntries(other), &p.nonterminalScratch)
			for i, word := range p.sets.get(p.takeableIDs[other]) {
				takeable[i] &= word
			}
			for i, word := range otherTokens {
				tokens[i] |= word
			}
			if int(other) < len(p.reservedIDs) {
				for i, word := range p.sets.get(p.reservedIDs[other].reserved) {
					reserved[i] |= word
				}
				for i, word := range p.sets.get(p.reservedIDs[other].allowed) {
					allowed[i] &= word
				}
			}
			// Nothing reads the entries of a state whose group has merged into another.
			p.states[other].TerminalEntries = TerminalEntries{}
			p.states[other].NonterminalEntries = NonterminalEntries{}
			p.parents[other] = root

			other = p.tentativeNext[other]
		}
		// The symbols are distinct, so the order is that of sort_unstable_by_key.
		slices.SortFunc(p.terminalScratch, func(a, b parseStateEntry[ActionListID]) int {
			return CompareSymbol(a.symbol, b.symbol)
		})
		terminalEntries.insertSorted(p.symbolLists, p.terminalScratch)
		// Each tentative group is committed once, at its root.
		p.tentativeNext[root] = root
		p.states[root].TerminalEntries = terminalEntries
		p.states[root].NonterminalEntries = nonterminalEntries
		p.takeableIDs[root] = p.sets.reintern(p.takeableIDs[root], takeable)
		p.tokenIDs[root] = p.sets.reintern(p.tokenIDs[root], tokens)
		if int(root) < len(p.reservedIDs) {
			wordIDs := p.reservedIDs[root]
			p.reservedIDs[root] = minimizeWordSetIDs{
				reserved: p.sets.reintern(wordIDs.reserved, reserved),
				allowed:  p.sets.reintern(wordIDs.allowed, allowed),
			}
		}
	}
}

// compatible reports whether the groups of root1 and root2 are compatible,
// apart from what their shared symbols lead to: the pairs of states that
// those lead to go onto pending, to be merged too. When tokensChecked is
// true, the caller has made sure that they can take the tokens of each
// other.
//
// compatible is StateMerger::compatible. Upstream logs why the groups
// cannot merge, and the port leaves out the log lines.
func (p *minimizeStateMerger) compatible(
	root1, root2 ParseStateID,
	tokensChecked bool,
	pending *[]minimizeStatePair,
) minimizeCompatibility {
	// A shift into a non-terminal extra can pair a state with one of another core.
	states := p.states
	if states[root1].CoreID != states[root2].CoreID {
		return minimizeIncompatibleCheaply
	}
	if len(p.reservedIDs) > 0 && p.reservedWordsConflict(root1, root2) {
		return minimizeIncompatibleCheaply
	}

	// Each group must be able to take the tokens that only the other has.
	if !tokensChecked && !p.canTakeTokens(root1, root2) {
		return minimizeIncompatibleCheaply
	}

	// The tokens they share must have the same actions.
	entries1 := p.terminalEntries(root1)
	entries2 := p.terminalEntries(root2)
	ids1, ids2 := entries1.IDs(), entries2.IDs()
	if entries1.Symbols() == entries2.Symbols() {
		for i, id1 := range ids1 {
			if p.actionListsConflict(id1, ids2[i], pending) {
				return minimizeIncompatibleCostly
			}
		}
	} else {
		symbols1 := entries1.Keys(p.symbolLists)
		symbols2 := entries2.Keys(p.symbolLists)
		i, j := 0, 0
		for i < len(symbols1) && j < len(symbols2) {
			switch CompareSymbol(symbols1[i], symbols2[j]) {
			case -1:
				i++
			case 1:
				j++
			default:
				if p.actionListsConflict(ids1[i], ids2[j], pending) {
					return minimizeIncompatibleCostly
				}
				i++
				j++
			}
		}
	}

	nonterminals1 := p.nonterminalEntries(root1)
	nonterminals2 := p.nonterminalEntries(root2)
	i, j := 0, 0
	for i < len(nonterminals1) && j < len(nonterminals2) {
		switch CompareSymbol(nonterminals1[i].symbol, nonterminals2[j].symbol) {
		case -1:
			i++
		case 1:
			j++
		default:
			action1, action2 := nonterminals1[i].value, nonterminals2[j].value
			switch {
			case action1.Kind == GotoActionGoto && action2.Kind == GotoActionGoto:
				if !p.pushPending(action1.State, action2.State, pending) {
					return minimizeIncompatibleCostly
				}
			case action1.Kind == GotoActionShiftExtra && action2.Kind == GotoActionShiftExtra:
			default:
				return minimizeIncompatibleCostly
			}
			i++
			j++
		}
	}
	return minimizeCompatible
}

// actionListsConflict reports whether two entries for the same token cannot
// be merged. The pairs of states that they shift to go onto pending.
//
// actionListsConflict is StateMerger::action_lists_conflict.
func (p *minimizeStateMerger) actionListsConflict(id1, id2 ActionListID, pending *[]minimizeStatePair) bool {
	if id1.Index() == id2.Index() {
		return false
	}
	actionLists := &p.minimizer.parseTable.ActionLists
	actions1 := actionLists.Get(id1)
	actions2 := actionLists.Get(id2)
	if len(actions1) != len(actions2) {
		return true
	}
	for i := range actions1 {
		action1, action2 := actions1[i], actions2[i]
		if action1.Kind == ParseActionShift && action2.Kind == ParseActionShift &&
			action1.IsRepetition == action2.IsRepetition {
			if !p.pushPending(action1.State, action2.State, pending) {
				return true
			}
		} else if action1 != action2 {
			return true
		}
	}
	return false
}

// minimizeOrdered returns a pair of states, the lowest first.
//
// minimizeOrdered is ordered.
func minimizeOrdered(a, b ParseStateID) minimizeStatePair {
	if a < b {
		return minimizeStatePair{a, b}
	}
	return minimizeStatePair{b, a}
}

// minimizeCompatibility tells whether two groups of states can be merged,
// apart from their successors.
//
// minimizeCompatibility is Compatibility.
type minimizeCompatibility uint8

// The kinds of compatibility.
const (
	// minimizeCompatible is yes: they can be merged.
	minimizeCompatible minimizeCompatibility = iota
	// minimizeIncompatibleCheaply is no: their cores, reserved words, or
	// tokens differ (which bitsets show cheaply).
	minimizeIncompatibleCheaply
	// minimizeIncompatibleCostly is no: comparing their actions shows it.
	minimizeIncompatibleCostly
)

// String returns the name of the variant of upstream.
func (c minimizeCompatibility) String() string {
	switch c {
	case minimizeCompatible:
		return "Compatible"
	case minimizeIncompatibleCheaply:
		return "Cheaply"
	case minimizeIncompatibleCostly:
		return "Costly"
	}
	return "minimizeCompatibility(" + strconv.Itoa(int(c)) + ")"
}

// minimizer holds the parse table and what the steps of MinimizeParseTable
// read.
//
// minimizer is Minimizer. strPool is used only by the log lines of
// upstream.
type minimizer struct {
	parseTable     *ParseTable
	syntaxGrammar  *SyntaxGrammar
	lexicalGrammar *LexicalGrammar
	// indexer gives each token its bit in minimizeTokenSets.
	indexer          symbolIndexer
	tokenConflictMap *TokenConflictMap
	keywords         *TokenSet
	// hasReservedWords reports whether a reserved word set of the grammar
	// is not empty.
	hasReservedWords bool
	simpleAliases    AliasMap
	strPool          *StrPool
}

// removeUnitReductions finds each state whose only actions reduce the same
// hidden unit rule, and makes the shifts and the gotos to such a state go to
// where the reduction goes.
//
// removeUnitReductions is Minimizer::remove_unit_reductions. Upstream only
// looks up the FxHashSet aliasedSymbols and the FxHashMaps
// unitReductionSymbolsByState and actionListIDs.
func (m *minimizer) removeUnitReductions() {
	aliasedSymbols := make(map[Symbol]bool)
	// Include appended productions, where inlining can copy an alias onto
	// the symbols that replace the inlined step.
	for _, step := range m.syntaxGrammar.Steps {
		if _, ok := step.GetAlias(); ok {
			aliasedSymbols[step.Symbol()] = true
		}
	}

	isUnitReductionSymbol := func(symbol Symbol) bool {
		if _, ok := m.simpleAliases[symbol]; ok {
			return false
		}
		if slices.Contains(m.syntaxGrammar.SupertypeSymbols, symbol) ||
			slices.Contains(m.syntaxGrammar.ExtraSymbols, symbol) ||
			aliasedSymbols[symbol] {
			return false
		}
		index, ok := symbol.NonTerminalIndex()
		return ok && m.syntaxGrammar.Variables[index].Kind != VariableNamed
	}

	unitReductionSymbolsByState := make(map[ParseStateID]Symbol)
	for i := range m.parseTable.States {
		state := &m.parseTable.States[i]
		if state.HasEOFGatedReduce {
			continue
		}
		onlyUnitReductions := true
		var unitReductionSymbol Symbol
		hasUnitReductionSymbol := false
		for _, id := range state.TerminalEntries.IDs() {
			for _, action := range m.parseTable.ActionLists.Get(id) {
				if action.Kind == ParseActionShiftExtra {
					continue
				}
				if action.Kind == ParseActionReduce &&
					action.ChildCount == 1 &&
					action.ProductionID == 0 &&
					isUnitReductionSymbol(action.Symbol) &&
					(!hasUnitReductionSymbol || unitReductionSymbol == action.Symbol) {
					unitReductionSymbol, hasUnitReductionSymbol = action.Symbol, true
					continue
				}
				onlyUnitReductions = false
				break
			}

			if !onlyUnitReductions {
				break
			}
		}

		if hasUnitReductionSymbol && onlyUnitReductions {
			unitReductionSymbolsByState[ParseStateID(i)] = unitReductionSymbol
		}
	}

	if len(unitReductionSymbolsByState) == 0 {
		return
	}

	actionListIDs := make(map[string]uint32)
	actionLists := &m.parseTable.ActionLists
	for stateIndex := range m.parseTable.States {
		done := false
		for !done {
			done = true
			state := &m.parseTable.States[stateIndex]

			state.UpdateNonterminalReferences(func(otherStateID ParseStateID, state *ParseState) ParseStateID {
				symbol, ok := unitReductionSymbolsByState[otherStateID]
				if !ok {
					return otherStateID
				}
				done = false
				if action, ok := state.NonterminalEntries.Get(symbol); ok && action.Kind == GotoActionGoto {
					return action.State
				}
				return otherStateID
			})

			ids := state.TerminalEntries.IDs()
			for i := range ids {
				id := &ids[i]
				actions := ActionListFromSlice(actionLists.Get(*id))
				changed := false
				for j := range actions {
					action := &actions[j]
					// A Shift onto a unit-reduction state (one whose only action reduces a
					// single `symbol`) can skip it. Shift then reduce then goto is equivalent
					// to shifting straight to the goto target for `symbol` in this case.
					if action.Kind != ParseActionShift {
						continue
					}
					symbol, ok := unitReductionSymbolsByState[action.State]
					if !ok {
						continue
					}
					if newTarget, ok := state.NonterminalEntries.Get(symbol); ok &&
						newTarget.Kind == GotoActionGoto &&
						newTarget.State != action.State {
						action.State = newTarget.State
						changed = true
						done = false
					}
				}
				if changed {
					index := actionLists.Intern(actionListIDs, actions)
					*id = NewActionListID(index, id.Reusable())
				}
			}
		}
	}
}

// mergeCompatibleStates merges the states that are compatible, with
// minimizeStateMerger, and makes one state of each group.
//
// mergeCompatibleStates is Minimizer::merge_compatible_states.
func (m *minimizer) mergeCompatibleStates() {
	states := m.parseTable.States
	stateIDsByGroupID, groupIDsByStateID := newMinimizeStateMerger(m, states, &m.parseTable.SymbolLists).merge()

	// The runtime needs the error and start states to hold ids 0 and 1. `merge`
	// numbers groups by their lowest state, and neither of the two shares its core.
	if len(groupIDsByStateID) < 2 || groupIDsByStateID[0] != 0 || groupIDsByStateID[1] != 1 {
		panic("generate: the error state and the start state are not groups 0 and 1")
	}

	// Create a list of new parse states: one state for each group of old states. A group's
	// lowest state, its root, already has the group's entries.
	newStates := make([]ParseState, 0, len(stateIDsByGroupID))
	for _, stateIDs := range stateIDsByGroupID {
		parseState := states[stateIDs[0]]
		states[stateIDs[0]] = ParseState{}
		for _, stateID := range stateIDs[1:] {
			otherParseState := states[stateID]
			states[stateID] = ParseState{}

			parseState.HasEOFGatedReduce = parseState.HasEOFGatedReduce || otherParseState.HasEOFGatedReduce
			parseState.ReservedWords.InsertAll(&otherParseState.ReservedWords)
		}
		if len(stateIDs) > 1 {
			for _, symbol := range parseState.TerminalEntries.Keys(&m.parseTable.SymbolLists) {
				parseState.ReservedWords.Remove(symbol)
			}
		}

		// Update the new state's outgoing references using the new grouping.
		parseState.UpdateNonterminalReferences(func(stateID ParseStateID, _ *ParseState) ParseStateID {
			return groupIDsByStateID[stateID]
		})
		newStates = append(newStates, parseState)
	}

	m.parseTable.States = newStates
	m.parseTable.RemapTerminalReferences(func(stateID ParseStateID) ParseStateID {
		return groupIDsByStateID[stateID]
	})
}

// removeUnusedStates removes each state that no state refers to, except the
// error state and the start state, and renumbers the references.
//
// removeUnusedStates is Minimizer::remove_unused_states.
func (m *minimizer) removeUnusedStates() {
	states := m.parseTable.States
	stateUsageMap := make([]bool, len(states))

	stateUsageMap[0] = true
	stateUsageMap[1] = true

	for i := range states {
		for referencedState := range states[i].ReferencedStates(&m.parseTable.ActionLists) {
			stateUsageMap[referencedState] = true
		}
	}
	removedPredecessorCount := 0
	stateReplacementMap := make([]ParseStateID, len(states))
	for stateID := range states {
		stateReplacementMap[stateID] = ParseStateID(stateID - removedPredecessorCount)
		if !stateUsageMap[stateID] {
			removedPredecessorCount++
		}
	}
	stateID := 0
	originalStateID := 0
	for stateID < len(states) {
		if stateUsageMap[originalStateID] {
			states[stateID].UpdateNonterminalReferences(func(otherStateID ParseStateID, _ *ParseState) ParseStateID {
				return stateReplacementMap[otherStateID]
			})
			stateID++
		} else {
			states = slices.Delete(states, stateID, stateID+1)
		}
		originalStateID++
	}
	m.parseTable.States = states
	m.parseTable.RemapTerminalReferences(func(stateID ParseStateID) ParseStateID {
		return stateReplacementMap[stateID]
	})
}

// reorderStatesByDescendingSize orders the states by descending number of
// entries, after the error state and the start state, and renumbers the
// references.
//
// reorderStatesByDescendingSize is
// Minimizer::reorder_states_by_descending_size. Upstream sorts with
// sort_unstable_by_key, and many states have the same number of entries. The
// order of such states reaches the parser, so the port sorts with
// minimizeSortUnstableByKey, a port of that sort.
func (m *minimizer) reorderStatesByDescendingSize() {
	states := m.parseTable.States
	// Get a mapping of old state index -> new_state_index
	oldIDsByNewID := make([]int, len(states))
	for i := range oldIDsByNewID {
		oldIDsByNewID[i] = i
	}
	minimizeSortUnstableByKey(oldIDsByNewID, func(i int) int64 {
		// Don't change states 0 (the error state) or 1 (the start state).
		if i <= 1 {
			return int64(i) - 1_000_000
		}

		// Reorder all the other states by descending symbol count.
		state := &states[i]
		return -int64(state.TerminalEntries.Len() + state.NonterminalEntries.Len())
	})

	// Get the inverse mapping
	newIDsByOldID := make([]ParseStateID, len(oldIDsByNewID))
	for id, oldID := range oldIDsByNewID {
		newIDsByOldID[oldID] = ParseStateID(id)
	}

	// Reorder the parse states and update their references to reflect
	// the new ordering.
	newStates := make([]ParseState, 0, len(oldIDsByNewID))
	for _, oldID := range oldIDsByNewID {
		state := states[oldID]
		states[oldID] = ParseState{}
		state.UpdateNonterminalReferences(func(id ParseStateID, _ *ParseState) ParseStateID {
			return newIDsByOldID[id]
		})
		newStates = append(newStates, state)
	}
	m.parseTable.States = newStates
	m.parseTable.RemapTerminalReferences(func(id ParseStateID) ParseStateID {
		return newIDsByOldID[id]
	})
}

// The rest of the file ports the unstable sort of the Rust standard library
// of rustc 1.97.1, in library/core/src/slice/sort, for a slice of usize on
// x86_64. That sort is ipnsort, and it does not keep the order of equal
// elements. The port takes the branches that the standard library takes for
// an element of 8 bytes that is Copy: the small sort is small_sort_network,
// and the partition is partition_lomuto_branchless_cyclic. The Rust code
// moves the elements with pointers and a gap, and the Go code moves the same
// elements with indices, in the same order.

// minimizeSortUnstableByKey sorts v by the key of each element, as
// slice::sort_unstable_by_key does.
//
// minimizeSortUnstableByKey is slice::sort_unstable_by_key.
func minimizeSortUnstableByKey(v []int, key func(int) int64) {
	minimizeSortUnstable(v, func(a, b int) bool { return key(a) < key(b) })
}

// minimizeSortUnstable sorts v with isLess.
//
// minimizeSortUnstable is sort::unstable::sort.
func minimizeSortUnstable(v []int, isLess func(a, b int) bool) {
	// Instrumenting the standard library showed that 90+% of the calls to sort
	// by rustc are either of size 0 or 1.
	n := len(v)
	if n < 2 {
		return
	}

	// More advanced sorting methods than insertion sort are faster if called in
	// a hot loop for small inputs, but for general-purpose code the small
	// binary size of insertion sort is more important.
	const maxLenAlwaysInsertionSort = 20
	if n <= maxLenAlwaysInsertionSort {
		minimizeInsertionSortShiftLeft(v, 1, isLess)
		return
	}

	minimizeIPNSort(v, isLess)
}

// minimizeIPNSort sorts v, which has more than 20 elements.
//
// minimizeIPNSort is sort::unstable::ipnsort.
func minimizeIPNSort(v []int, isLess func(a, b int) bool) {
	n := len(v)
	runLen, wasReversed := minimizeFindExistingRun(v, isLess)

	if runLen == n {
		if wasReversed {
			slices.Reverse(v)
		}
		return
	}

	// Limit the number of imbalanced partitions to `2 * floor(log2(len))`.
	// The binary OR by one is used to eliminate the zero-check in the logarithm.
	limit := uint32(2 * (bits.Len(uint(n|1)) - 1))
	minimizeQuicksort(v, 0, false, limit, isLess)
}

// minimizeFindExistingRun returns the length of the run of sorted elements
// at the start of v, and true when the run is strictly descending.
//
// minimizeFindExistingRun is sort::shared::find_existing_run.
func minimizeFindExistingRun(v []int, isLess func(a, b int) bool) (int, bool) {
	n := len(v)
	if n < 2 {
		return n, false
	}

	runLen := 2
	strictlyDescending := isLess(v[1], v[0])
	if strictlyDescending {
		for runLen < n && isLess(v[runLen], v[runLen-1]) {
			runLen++
		}
	} else {
		for runLen < n && !isLess(v[runLen], v[runLen-1]) {
			runLen++
		}
	}
	return runLen, strictlyDescending
}

// minimizeSmallSortThreshold is the length up to which the quicksort uses
// the small sort: SMALL_SORT_NETWORK_THRESHOLD, which the standard library
// picks for a Copy type of at most 8 bytes.
const minimizeSmallSortThreshold = 32

// minimizeQuicksort sorts v. hasAncestorPivot tells whether v has a
// predecessor in the original slice, ancestorPivot. limit is the number of
// imbalanced partitions that are allowed before the sort switches to
// heapsort.
//
// minimizeQuicksort is sort::unstable::quicksort::quicksort. Upstream holds
// the ancestor pivot by reference. The element does not move while the
// reference lives, so a copy of its value is the same.
func minimizeQuicksort(v []int, ancestorPivot int, hasAncestorPivot bool, limit uint32, isLess func(a, b int) bool) {
	for {
		if len(v) <= minimizeSmallSortThreshold {
			minimizeSmallSortNetwork(v, isLess)
			return
		}

		// If too many bad pivot choices were made, simply fall back to heapsort in order to
		// guarantee `O(N x log(N))` worst-case.
		if limit == 0 {
			minimizeHeapsort(v, isLess)
			return
		}

		limit--

		// Choose a pivot and try guessing whether the slice is already sorted.
		pivotPos := minimizeChoosePivot(v, isLess)

		// If the chosen pivot is equal to the predecessor, then it's the smallest element in the
		// slice. Partition the slice into elements equal to and elements greater than the pivot.
		// This case is usually hit when the slice contains many duplicate elements.
		if hasAncestorPivot && !isLess(ancestorPivot, v[pivotPos]) {
			numLt := minimizePartition(v, pivotPos, func(a, b int) bool { return !isLess(b, a) })

			// Continue sorting elements greater than the pivot. We know that `num_lt` contains
			// the pivot. So we can continue after `num_lt`.
			v = v[numLt+1:]
			hasAncestorPivot = false
			continue
		}

		// Partition the slice.
		numLt := minimizePartition(v, pivotPos, isLess)

		// Split the slice into `left`, `pivot`, and `right`.
		left, pivot, right := v[:numLt], v[numLt], v[numLt+1:]

		// Recurse into the left side. We have a fixed recursion limit, testing shows no real
		// benefit for recursing into the shorter side.
		minimizeQuicksort(left, ancestorPivot, hasAncestorPivot, limit, isLess)

		// Continue with the right side.
		v = right
		ancestorPivot, hasAncestorPivot = pivot, true
	}
}

// minimizePartition moves the elements of v that are less than v[pivot] to
// the left of it, and the other elements to the right of it. It returns the
// number of elements that are less.
//
// minimizePartition is sort::unstable::quicksort::partition.
func minimizePartition(v []int, pivot int, isLess func(a, b int) bool) int {
	if len(v) == 0 {
		return 0
	}

	// Place the pivot at the beginning of slice.
	v[0], v[pivot] = v[pivot], v[0]
	numLt := minimizePartitionLomutoBranchlessCyclic(v[1:], v[0], isLess)

	// Place the pivot between the two partitions.
	v[0], v[numLt] = v[numLt], v[0]
	return numLt
}

// minimizePartitionLomutoBranchlessCyclic partitions v around pivot, and
// returns the number of elements that are less than pivot.
//
// minimizePartitionLomutoBranchlessCyclic is
// sort::unstable::quicksort::partition_lomuto_branchless_cyclic. Upstream
// unrolls the loop twice, which does not change the order of the steps. The
// last step takes the value that the gap saved at the start.
func minimizePartitionLomutoBranchlessCyclic(v []int, pivot int, isLess func(a, b int) bool) int {
	n := len(v)
	if n == 0 {
		return 0
	}

	gapValue := v[0]
	gapPos := 0
	numLt := 0
	for right := 1; ; right++ {
		isDone := right == n
		var rightValue int
		if isDone {
			rightValue = gapValue
		} else {
			rightValue = v[right]
		}

		rightIsLt := isLess(rightValue, pivot)
		v[gapPos] = v[numLt]
		v[numLt] = rightValue
		gapPos = right
		if rightIsLt {
			numLt++
		}

		if isDone {
			break
		}
	}
	return numLt
}

// minimizePseudoMedianRecThreshold is the length from which the choice of
// the pivot takes a pseudomedian recursively.
//
// minimizePseudoMedianRecThreshold is PSEUDO_MEDIAN_REC_THRESHOLD.
const minimizePseudoMedianRecThreshold = 64

// minimizeChoosePivot returns the index of the pivot of v, which has at
// least 8 elements.
//
// minimizeChoosePivot is sort::shared::pivot::choose_pivot.
func minimizeChoosePivot(v []int, isLess func(a, b int) bool) int {
	n := len(v)
	if n < 8 {
		panic("generate: choose a pivot of fewer than 8 elements")
	}

	lenDiv8 := n / 8
	a := 0           // [0, floor(n/8))
	b := lenDiv8 * 4 // [4*floor(n/8), 5*floor(n/8))
	c := lenDiv8 * 7 // [7*floor(n/8), 8*floor(n/8))

	if n < minimizePseudoMedianRecThreshold {
		return minimizeMedian3(v, a, b, c, isLess)
	}
	return minimizeMedian3Rec(v, a, b, c, lenDiv8, isLess)
}

// minimizeMedian3Rec returns the index of an approximate median of 3
// elements from the sections of n elements at a, b and c, or recursively
// from an approximation of each, if they're large enough.
//
// minimizeMedian3Rec is sort::shared::pivot::median3_rec.
func minimizeMedian3Rec(v []int, a, b, c, n int, isLess func(a, b int) bool) int {
	if n*8 >= minimizePseudoMedianRecThreshold {
		n8 := n / 8
		a = minimizeMedian3Rec(v, a, a+n8*4, a+n8*7, n8, isLess)
		b = minimizeMedian3Rec(v, b, b+n8*4, b+n8*7, n8, isLess)
		c = minimizeMedian3Rec(v, c, c+n8*4, c+n8*7, n8, isLess)
	}
	return minimizeMedian3(v, a, b, c, isLess)
}

// minimizeMedian3 returns the index of the median of the elements at a, b
// and c.
//
// minimizeMedian3 is sort::shared::pivot::median3.
func minimizeMedian3(v []int, a, b, c int, isLess func(a, b int) bool) int {
	x := isLess(v[a], v[b])
	y := isLess(v[a], v[c])
	if x == y {
		// If x=y=0 then b, c <= a. In this case we want to return max(b, c).
		// If x=y=1 then a < b, c. In this case we want to return min(b, c).
		// By toggling the outcome of b < c using XOR x we get this behavior.
		if z := isLess(v[b], v[c]); z != x {
			return c
		}
		return b
	}
	// Either c <= a < b or b <= a < c, thus a is our median.
	return a
}

// minimizeHeapsort sorts v with heapsort.
//
// minimizeHeapsort is sort::unstable::heapsort::heapsort.
func minimizeHeapsort(v []int, isLess func(a, b int) bool) {
	n := len(v)
	for i := n + n/2 - 1; i >= 0; i-- {
		siftIdx := 0
		if i >= n {
			siftIdx = i - n
		} else {
			v[0], v[i] = v[i], v[0]
		}
		minimizeSiftDown(v[:min(i, n)], siftIdx, isLess)
	}
}

// minimizeSiftDown moves the element at node down the heap v. The heap
// keeps the invariant parent >= child.
//
// minimizeSiftDown is sort::unstable::heapsort::sift_down.
func minimizeSiftDown(v []int, node int, isLess func(a, b int) bool) {
	n := len(v)
	for {
		// Children of `node`.
		child := 2*node + 1
		if child >= n {
			break
		}

		// Choose the greater child.
		if child+1 < n && isLess(v[child], v[child+1]) {
			child++
		}

		// Stop if the invariant holds at `node`.
		if !isLess(v[node], v[child]) {
			break
		}

		v[node], v[child] = v[child], v[node]
		node = child
	}
}

// minimizeSmallSortNetwork sorts v, which has at most 32 elements, with
// sorting networks, insertion sort and a merge.
//
// minimizeSmallSortNetwork is sort::shared::smallsort::small_sort_network.
func minimizeSmallSortNetwork(v []int, isLess func(a, b int) bool) {
	n := len(v)
	if n < 2 {
		return
	}

	lenDiv2 := n / 2
	noMerge := n < 18

	initialRegionLen := lenDiv2
	if noMerge {
		initialRegionLen = n
	}
	region := v[:initialRegionLen]
	first := true
	for {
		presortedLen := 1
		if len(region) >= 13 {
			minimizeSortNetwork(region, minimizeSort13Optimal[:], isLess)
			presortedLen = 13
		} else if len(region) >= 9 {
			minimizeSortNetwork(region, minimizeSort9Optimal[:], isLess)
			presortedLen = 9
		}

		minimizeInsertionSortShiftLeft(region, presortedLen, isLess)

		if noMerge {
			return
		}

		if !first {
			break
		}
		first = false
		region = v[lenDiv2:]
	}

	scratch := make([]int, n)
	minimizeBidirectionalMerge(v, scratch, isLess)
	copy(v, scratch)
}

// minimizeSort9Optimal is the optimal sorting network of 9 elements, from
// https://bertdobbelaere.github.io/sorting_networks.html. Each pair is a
// call of swap_if_less.
//
// minimizeSort9Optimal is the network of sort::shared::smallsort::sort9_optimal.
var minimizeSort9Optimal = [...][2]int{
	{0, 3}, {1, 7}, {2, 5}, {4, 8}, {0, 7}, {2, 4}, {3, 8}, {5, 6}, {0, 2},
	{1, 3}, {4, 5}, {7, 8}, {1, 4}, {3, 6}, {5, 7}, {0, 1}, {2, 4}, {3, 5},
	{6, 8}, {2, 3}, {4, 5}, {6, 7}, {1, 2}, {3, 4}, {5, 6},
}

// minimizeSort13Optimal is the optimal sorting network of 13 elements, from
// https://bertdobbelaere.github.io/sorting_networks.html. Each pair is a
// call of swap_if_less.
//
// minimizeSort13Optimal is the network of
// sort::shared::smallsort::sort13_optimal.
var minimizeSort13Optimal = [...][2]int{
	{0, 12}, {1, 10}, {2, 9}, {3, 7}, {5, 11}, {6, 8}, {1, 6}, {2, 3}, {4, 11},
	{7, 9}, {8, 10}, {0, 4}, {1, 2}, {3, 6}, {7, 8}, {9, 10}, {11, 12}, {4, 6},
	{5, 9}, {8, 11}, {10, 12}, {0, 5}, {3, 8}, {4, 7}, {6, 11}, {9, 10}, {0, 1},
	{2, 5}, {6, 9}, {7, 8}, {10, 11}, {1, 3}, {2, 4}, {5, 6}, {9, 10}, {1, 2},
	{3, 4}, {5, 7}, {6, 8}, {2, 3}, {4, 5}, {6, 7}, {8, 9}, {3, 4}, {5, 6},
}

// minimizeSortNetwork applies a sorting network to the first elements of v.
// For each pair, it swaps the two elements when the second is less than the
// first. It does not swap equal elements.
//
// minimizeSortNetwork is sort9_optimal and sort13_optimal, with
// swap_if_less, of sort::shared::smallsort.
func minimizeSortNetwork(v []int, network [][2]int, isLess func(a, b int) bool) {
	for _, pair := range network {
		a, b := pair[0], pair[1]
		if isLess(v[b], v[a]) {
			v[a], v[b] = v[b], v[a]
		}
	}
}

// minimizeInsertTail sorts v[:tail+1], when v[:tail] is already sorted.
//
// minimizeInsertTail is sort::shared::smallsort::insert_tail.
func minimizeInsertTail(v []int, tail int, isLess func(a, b int) bool) {
	sift := tail - 1
	if !isLess(v[tail], v[sift]) {
		return
	}

	tmp := v[tail]
	gap := tail
	for {
		v[gap] = v[sift]
		gap = sift

		if sift == 0 {
			break
		}

		sift--
		if !isLess(tmp, v[sift]) {
			break
		}
	}
	v[gap] = tmp
}

// minimizeInsertionSortShiftLeft sorts v, when v[:offset] is already sorted.
//
// minimizeInsertionSortShiftLeft is
// sort::shared::smallsort::insertion_sort_shift_left.
func minimizeInsertionSortShiftLeft(v []int, offset int, isLess func(a, b int) bool) {
	if offset == 0 || offset > len(v) {
		panic("generate: the offset of an insertion sort is out of range")
	}
	for tail := offset; tail < len(v); tail++ {
		minimizeInsertTail(v, tail, isLess)
	}
}

// minimizeBidirectionalMerge merges the sorted halves v[:len(v)/2] and
// v[len(v)/2:] into dst. It merges from the front and from the back at the
// same time.
//
// minimizeBidirectionalMerge is sort::shared::smallsort::bidirectional_merge,
// with merge_up and merge_down.
func minimizeBidirectionalMerge(v, dst []int, isLess func(a, b int) bool) {
	n := len(v)
	lenDiv2 := n / 2

	left := 0
	right := lenDiv2
	out := 0

	leftRev := lenDiv2 - 1
	rightRev := n - 1
	outRev := n - 1

	for range lenDiv2 {
		// merge_up
		if !isLess(v[right], v[left]) {
			dst[out] = v[left]
			left++
		} else {
			dst[out] = v[right]
			right++
		}
		out++

		// merge_down
		if !isLess(v[rightRev], v[leftRev]) {
			dst[outRev] = v[rightRev]
			rightRev--
		} else {
			dst[outRev] = v[leftRev]
			leftRev--
		}
		outRev--
	}

	leftEnd := leftRev + 1
	rightEnd := rightRev + 1

	// Odd length, so one element is left unconsumed in the input.
	if n%2 != 0 {
		if left < leftEnd {
			dst[out] = v[left]
			left++
		} else {
			dst[out] = v[right]
			right++
		}
	}

	// We now should have consumed the full input exactly once. This can only fail if the
	// user-provided comparison function fails to implement a strict weak ordering.
	if left != leftEnd || right != rightEnd {
		panic("user-provided comparison function does not correctly implement a total order")
	}
}
