package inject

import (
	"fmt"

	"github.com/xo/transit"
)

// This file holds the options of Layers. It ports no upstream file. The
// options are an API that upstream does not have (D28), except WithTree,
// which ports a parameter of upstream (D156). WithReplacer replaces the text
// of nodes before a layer is parsed, so that a variable of the input of usql
// reaches the SQL grammar as a placeholder of the same length (D101), and
// so that the body of a function of PostgreSQL in single quotes reaches
// plpgsql with its quotes made single.

// Option changes what Layers does.
type Option func(*options)

// options holds the options of one call of Layers.
type options struct {
	replacer Replacer
	// offset reads the directive #offset! of an injection pattern
	// (WithOffset).
	offset bool
	// tree is the tree of WithTree, or nil.
	tree *transit.Tree
}

// WithTree gives Layers a tree that is already parsed from the text with the
// language of the configuration, such as the tree of the last parse of an
// editor. The root layer uses a copy of the tree in place of a parse of the
// text, and its ranges are the included ranges of the tree, which also bound
// the injections. When the language of the tree is not the language of the
// configuration, Layers returns ErrLanguageMismatch, wrapped (D156).
//
// WithTree is the tree parameter of Highlighter::highlight. Upstream takes
// it as a parameter. It is an option here, so that a call of Layers with no
// tree does not change.
func WithTree(tree *transit.Tree) Option {
	return func(o *options) { o.tree = tree }
}

// Replacer gives the text that takes the place of the node n of a parent
// layer in the text of the injected layer of the language name, and true.
// It returns false for a node whose text stays. src is the Text of the
// parent layer, which has the offsets of the text of Layers. The text must
// have as many bytes as the node, so that every offset of the layer stays
// the same.
type Replacer func(name string, n transit.Node, src []byte) ([]byte, bool)

// WithReplacer makes Layers ask r about the nodes of the parent layer that
// an injected layer holds, before it parses that layer. Layers walks the
// named and anonymous nodes of the parent tree inside the ranges of the
// layer, from the root down. It asks r about each node that the ranges hold
// whole, and about each leaf node that the ranges hold in part, such as a
// string whose quotes are outside the ranges. When r gives a text for a
// node, the layer parses that text in place of the part of the node inside
// its ranges, and Layers does not ask r about the children of the node.
//
// The root layer has no parent, so its text stays. An injected layer starts
// from the Text of its parent layer, so a replacement in a layer reaches the
// layers inside it. The injection queries match the text of Layers, not the
// Text of a layer.
func WithReplacer(r Replacer) Option {
	return func(o *options) { o.replacer = r }
}

// replaced returns the text that the layer of the language name over ranges
// parses: parentText, the Text of the parent layer, with the replacements
// of the replacer for the nodes of parent that the ranges hold. Only the
// bytes inside the ranges change. It returns parentText when nothing is
// replaced, and a copy of it when something is. A replacement whose length
// is not the length of its node is an error.
func (b *builder) replaced(name string, parent *transit.Tree, parentText []byte, ranges []transit.Range) ([]byte, error) {
	if b.replacer == nil || parent == nil {
		return parentText, nil
	}
	text, copied := parentText, false
	c := parent.Walk()
	for {
		n := c.Node()
		inside, overlaps := within(n, ranges)
		replacement, ok := []byte(nil), false
		if inside || overlaps && n.ChildCount() == 0 {
			replacement, ok = b.replacer(name, n, parentText)
		}
		if ok {
			if len(replacement) != n.EndByte()-n.StartByte() {
				return nil, fmt.Errorf("replacing the node %s at byte %d in the layer of %s: the text has %d bytes, and the node has %d",
					n.Kind(), n.StartByte(), name, len(replacement), n.EndByte()-n.StartByte())
			}
			if !copied {
				text, copied = append([]byte(nil), parentText...), true
			}
			for _, r := range ranges {
				start, end := max(n.StartByte(), r.StartByte), min(n.EndByte(), r.EndByte)
				if start < end {
					copy(text[start:end], replacement[start-n.StartByte():end-n.StartByte()])
				}
			}
		}
		if !ok && overlaps && c.GotoFirstChild() {
			continue
		}
		for !c.GotoNextSibling() {
			if !c.GotoParent() {
				return text, nil
			}
		}
	}
}

// within reports whether one of the ranges holds the whole node n, and
// whether one of them holds a part of it.
func within(n transit.Node, ranges []transit.Range) (inside, overlaps bool) {
	start, end := n.StartByte(), n.EndByte()
	for _, r := range ranges {
		if start >= r.StartByte && end <= r.EndByte && start < end {
			return true, true
		}
		if start < r.EndByte && end > r.StartByte {
			overlaps = true
		}
	}
	return false, overlaps
}
