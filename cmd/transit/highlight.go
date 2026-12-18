package main

import (
	"cmp"
	"context"
	"fmt"
	"slices"
	"strings"
	"sync"

	"github.com/xo/transit"
	"github.com/xo/transit/inject"
)

// mark is the highlight of one byte: the capture name, such as "keyword",
// and the language of the layer that captured it, such as "sql". A style
// can give a language an entry of its own, such as "keyword.sql"
// (styles.LookupLanguage). The zero mark is a byte that no capture names.
type mark struct {
	capture  string
	language string
}

// highlighter finds the capture name of each byte of a text. It parses the
// text, finds its injections with the package inject, and runs the
// highlight query of each layer.
type highlighter struct {
	parser *transit.Parser
	cursor *transit.QueryCursor
	// compiled holds the compiled queries of each language that the
	// highlighter used, or the error of compiling them.
	compiled map[*language]*compiled
}

// compiled is the compiled queries of a language.
type compiled struct {
	config *inject.Config
	// query is the highlight query, or nil for a language that has none,
	// such as sparql.
	query *transit.Query
	err   error
}

// newHighlighter returns a highlighter.
func newHighlighter() *highlighter {
	return &highlighter{
		parser:   transit.NewParser(),
		cursor:   transit.NewQueryCursor(),
		compiled: make(map[*language]*compiled),
	}
}

// compile returns the compiled queries of l, and compiles them the first
// time.
func (h *highlighter) compile(l *language) (*compiled, error) {
	if c, ok := h.compiled[l]; ok {
		return c, c.err
	}
	c := &compiled{}
	h.compiled[l] = c
	c.err = func() error {
		grammar := l.grammar()
		injections, err := l.readQueries(l.injections)
		if err != nil {
			return fmt.Errorf("reading the injection query of %s: %w", l.name, err)
		}
		if c.config, err = inject.NewConfig(grammar, l.name, injections); err != nil {
			return err
		}
		highlights, err := l.readQueries(l.highlights)
		switch {
		case err != nil:
			return fmt.Errorf("reading the highlight query of %s: %w", l.name, err)
		case strings.TrimSpace(highlights) == "":
			return nil
		}
		if c.query, err = transit.NewQuery(grammar, highlights); err != nil {
			return fmt.Errorf("compiling the highlight query of %s: %w", l.name, err)
		}
		return nil
	}()
	return c, c.err
}

// replacers gives the replacer of each grammar of a language that has one.
var replacers = sync.OnceValue(func() map[*transit.Language]inject.Replacer {
	m := map[*transit.Language]inject.Replacer{}
	for _, l := range languages {
		if l.replacer != nil {
			m[l.grammar()] = l.replacer
		}
	}
	return m
})

// replace is the replacer of every layer. It gives a node to the replacer
// of the grammar of the node, and it returns false for a grammar that has
// no replacer.
func replace(name string, n transit.Node, src []byte) ([]byte, bool) {
	if r, ok := replacers()[n.Language()]; ok {
		return r(name, n, src)
	}
	return nil, false
}

// highlight returns the capture name of each byte of src in the language
// l, or "" for a byte that no capture names, and whether each byte is in an
// ERROR or a MISSING node of the tree of l. An injected language that the
// command does not have, or whose queries do not compile, keeps the colors
// of the text around it.
func (h *highlighter) highlight(ctx context.Context, l *language, src []byte) ([]mark, []bool, error) {
	root, err := h.compile(l)
	if err != nil {
		return nil, nil, err
	}
	queries := map[*inject.Config]*transit.Query{root.config: root.query}
	lookup := func(name string) (*inject.Config, bool) {
		injected, ok := findLanguage(name)
		if !ok {
			return nil, false
		}
		c, err := h.compile(injected)
		if err != nil {
			return nil, false
		}
		queries[c.config] = c.query
		return c.config, true
	}
	// WithOffset reads #offset!, which trims the quotes of a string that an
	// injection query gives to another language (D153), and the replacer
	// makes single the doubled quotes in such a string of postgres
	layers, err := root.config.Layers(ctx, h.parser, src, lookup, inject.WithOffset(), inject.WithReplacer(replace))
	if err != nil {
		return nil, nil, fmt.Errorf("parsing the %s text: %w", l.name, err)
	}
	// A deeper layer is inside a layer above it, so it paints later and its
	// names win.
	slices.SortStableFunc(layers, func(a, b inject.Layer) int {
		return cmp.Compare(a.Depth, b.Depth)
	})
	names := make([]mark, len(src))
	errs := make([]bool, len(src))
	for _, layer := range layers {
		if layer.Depth == 0 {
			markErrors(layer.Tree.RootNode(), errs)
		}
		q := queries[layer.Config]
		if layer.Depth > 0 && q != nil {
			// The text of an injected layer is code, so the colors of the
			// layer around it, such as the color of a string, do not stay
			// under it. The delimiters, which are outside its ranges, keep
			// them.
			for _, r := range layer.Ranges {
				clear(names[min(r.StartByte, len(names)):min(r.EndByte, len(names))])
			}
		}
		if q != nil {
			h.capture(ctx, q, layer, names)
		}
	}
	return names, errs, ctx.Err()
}

// markErrors marks the bytes of each ERROR and MISSING node under n. A
// MISSING node has no bytes, so it marks the byte before it.
func markErrors(n transit.Node, errs []bool) {
	if !n.HasError() && !n.IsMissing() {
		return
	}
	if n.IsError() || n.IsMissing() {
		start, end := n.StartByte(), n.EndByte()
		if start == end && start > 0 {
			start--
		}
		for i := start; i < end && i < len(errs); i++ {
			errs[i] = true
		}
		if n.IsMissing() {
			return
		}
	}
	for i := range n.ChildCount() {
		if child, ok := n.Child(i); ok {
			markErrors(child, errs)
		}
	}
}

// capture runs the highlight query q on the tree of a layer, and writes the
// capture name of each byte that a capture covers, inside the ranges of the
// layer, to names. A later capture is inside an earlier one, after it, or a
// later pattern of the same node, so the innermost capture wins, and of two
// patterns that capture one node the last one wins, as the highlight test of
// transit keeps it (D80). A name that starts with an underscore belongs to a
// predicate, and it is not a highlight.
func (h *highlighter) capture(ctx context.Context, q *transit.Query, layer inject.Layer, names []mark) {
	captureNames := q.CaptureNames()
	language := layer.Config.Name()
	root := layer.Tree.RootNode()
	h.cursor.SetByteRange(root.StartByte(), root.EndByte())
	for m, i := range h.cursor.Captures(ctx, q, root, layer.Text) {
		c := m.Captures[i]
		name := captureNames[c.Index]
		if strings.HasPrefix(name, "_") {
			continue
		}
		for _, r := range layer.Ranges {
			start := max(c.Node.StartByte(), r.StartByte)
			end := min(c.Node.EndByte(), r.EndByte, len(names))
			for b := start; b < end; b++ {
				names[b] = mark{capture: name, language: language}
			}
		}
	}
}
