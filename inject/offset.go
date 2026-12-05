package inject

import (
	"bytes"
	"strconv"

	"github.com/xo/transit"
)

// This file holds the option WithOffset. It ports no upstream file: the
// highlighter of upstream does not read the directive #offset!, which
// Neovim gives to its queries, so the option is an API that upstream does
// not have (D28, D153).

// WithOffset makes Layers read the directive #offset! of an injection
// pattern, as Neovim does. The directive names the content capture and four
// numbers, which it adds to the row and the column of the start of the
// capture, and to the row and the column of its end:
//
//	((string) @injection.content
//	  (#offset! @injection.content 0 1 0 -1)
//	  (#set! injection.language "sql"))
//
// The layer of that pattern then parses the text of the string without its
// quotes. A column counts bytes. Without the option, Layers does what the
// highlighter of upstream does, and it ignores the directive.
func WithOffset() Option {
	return func(o *options) { o.offset = true }
}

// offset is the change that #offset! makes to the range of a capture.
type offset struct {
	startRow, startColumn, endRow, endColumn int
}

// contentOffset returns the #offset! of the content capture of the pattern
// of the query of config, and true, or false when the pattern has none. A
// directive whose numbers do not parse counts as none.
func contentOffset(config *Config, pattern int) (offset, bool) {
	for _, p := range config.query.GeneralPredicates(pattern) {
		if p.Operator != "offset!" || len(p.Args) != 5 ||
			!p.Args[0].IsCapture || p.Args[0].Capture != config.injectionContentCaptureIndex {
			continue
		}
		var n [4]int
		for i, a := range p.Args[1:] {
			v, err := strconv.Atoi(a.Value)
			if a.IsCapture || err != nil {
				return offset{}, false
			}
			n[i] = v
		}
		return offset{n[0], n[1], n[2], n[3]}, true
	}
	return offset{}, false
}

// offsetRange returns the range of the node n with the offset o, in the text
// src, and true. It returns false when the range would be empty, or would
// end before it starts, or would leave the text.
func offsetRange(n transit.Node, o offset, src []byte) (transit.Range, bool) {
	start := transit.Point{Row: n.StartPoint().Row + o.startRow, Column: n.StartPoint().Column + o.startColumn}
	end := transit.Point{Row: n.EndPoint().Row + o.endRow, Column: n.EndPoint().Column + o.endColumn}
	startByte, ok := byteOf(src, start)
	if !ok {
		return transit.Range{}, false
	}
	endByte, ok := byteOf(src, end)
	if !ok || endByte <= startByte {
		return transit.Range{}, false
	}
	return transit.Range{StartByte: startByte, EndByte: endByte, StartPoint: start, EndPoint: end}, true
}

// byteOf returns the offset of a point in src, and true, or false when the
// point is not in src.
func byteOf(src []byte, p transit.Point) (int, bool) {
	if p.Row < 0 || p.Column < 0 {
		return 0, false
	}
	line := 0
	for range p.Row {
		i := bytes.IndexByte(src[line:], '\n')
		if i < 0 {
			return 0, false
		}
		line += i + 1
	}
	if b := line + p.Column; b <= len(src) {
		return b, true
	}
	return 0, false
}

// clipRanges returns the parts of r that are inside the ranges of the parent
// layer, in order.
func clipRanges(parentRanges []transit.Range, r transit.Range) []transit.Range {
	var result []transit.Range
	for _, p := range parentRanges {
		c := r
		if p.StartByte > c.StartByte {
			c.StartByte, c.StartPoint = p.StartByte, p.StartPoint
		}
		if p.EndByte < c.EndByte {
			c.EndByte, c.EndPoint = p.EndByte, p.EndPoint
		}
		if c.StartByte < c.EndByte {
			result = append(result, c)
		}
	}
	return result
}
