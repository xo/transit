package main

import (
	"fmt"
	"html"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/xo/transit/styles"
)

// This file draws highlighted text as an SVG image, for --format svg. It
// came from the command test/cmd/stylesvg, which D149 replaced.

// The sizes of an image, in pixels. A character of the monospace font takes
// charWidth, so each segment of text starts at the column that it holds.
const (
	fontSize   = 13
	charWidth  = 7.8
	lineHeight = 17
	pad        = 12
	titleSize  = 22
	gap        = 16
	tabWidth   = 4
)

// tile is one text drawn in one style.
type tile struct {
	title string
	style *styles.Style
	src   []byte
	// names is the highlight of each byte.
	names []mark
	// errs reports whether each byte is in an ERROR or a MISSING node.
	errs []bool
	// lineNumbers writes the number of each line before it.
	lineNumbers bool
}

// segment is text of one line that has one entry and one error mark.
type segment struct {
	col  int
	text string
	name mark
	err  bool
	// lineNumber is the number of the line, which is drawn faint.
	lineNumber bool
}

// lines splits the text of the tile into lines of segments. A tab becomes
// spaces up to the next stop of tabWidth. A control character becomes its
// caret form, as in a terminal.
func (t *tile) lines() [][]segment {
	var lines [][]segment
	numbers := len(strconv.Itoa(strings.Count(string(t.src), "\n") + 1))
	start := func() ([]segment, int) {
		if !t.lineNumbers {
			return nil, 0
		}
		text := fmt.Sprintf("%*d ", numbers, len(lines)+1)
		return []segment{{text: text, lineNumber: true}}, len(text)
	}
	cur, col := start()
	for i := 0; i < len(t.src); {
		r, size := utf8.DecodeRune(t.src[i:])
		if r == '\n' {
			lines = append(lines, cur)
			cur, col = start()
			i += size
			continue
		}
		text := string(r)
		switch {
		case r == '\t':
			text = strings.Repeat(" ", tabWidth-col%tabWidth)
		case r == '\r':
			text = ""
		case r < 0x20:
			text = "^" + string(r+'@')
		case r == 0x7f:
			text = "^?"
		}
		name, err := t.names[i], t.errs[i]
		if n := len(cur); n > 0 && !cur[n-1].lineNumber && cur[n-1].name == name && cur[n-1].err == err {
			cur[n-1].text += text
		} else {
			cur = append(cur, segment{col: col, text: text, name: name, err: err})
		}
		col += utf8.RuneCountInString(text)
		i += size
	}
	if len(cur) > 0 && (!t.lineNumbers || len(cur) > 1) {
		lines = append(lines, cur)
	}
	return lines
}

// width returns the number of columns of the widest line.
func width(lines [][]segment) int {
	w := 0
	for _, l := range lines {
		if n := len(l); n > 0 {
			w = max(w, l[n-1].col+utf8.RuneCountInString(l[n-1].text))
		}
	}
	return w
}

// hex returns the color as #rrggbb, or def when it is not set.
func hex(c styles.Color, def string) string {
	if !c.IsSet() {
		return def
	}
	r, g, b := c.RGB()
	return fmt.Sprintf("#%02x%02x%02x", r, g, b)
}

// drawSheet draws the tiles in a grid of cols columns. Every tile of a sheet
// has the size of the largest one. A sheet of one tile has no margin.
func drawSheet(o out, tiles []tile, cols int) {
	if len(tiles) == 0 {
		return
	}
	cols = max(1, min(cols, len(tiles)))
	margin := float64(gap)
	if len(tiles) == 1 {
		margin = 0
	}
	all := make([][][]segment, len(tiles))
	maxCols, maxLines := 0, 0
	for i := range tiles {
		all[i] = tiles[i].lines()
		maxCols = max(maxCols, width(all[i]), utf8.RuneCountInString(tiles[i].heading()))
		maxLines = max(maxLines, len(all[i]))
	}
	tw := float64(maxCols)*charWidth + 2*pad
	th := float64(titleSize + maxLines*lineHeight + 2*pad)
	rows := (len(tiles) + cols - 1) / cols
	w := float64(cols)*tw + float64(cols-1)*gap + 2*margin
	h := float64(rows)*th + float64(rows-1)*gap + 2*margin
	o.printf(`<svg xmlns="http://www.w3.org/2000/svg" width="%.0f" height="%.0f" viewBox="0 0 %.0f %.0f">`+"\n", w, h, w, h)
	if len(tiles) > 1 {
		o.str(`<rect width="100%" height="100%" fill="#808080"/>` + "\n")
	}
	o.printf(`<style>text{font-family:"DejaVu Sans Mono",Menlo,Consolas,monospace;font-size:%dpx;white-space:pre}</style>`+"\n", fontSize)
	for i := range tiles {
		x := margin + float64(i%cols)*(tw+gap)
		y := margin + float64(i/cols)*(th+gap)
		drawTile(o, &tiles[i], all[i], x, y, tw, th)
	}
	o.str("</svg>\n")
}

// heading returns the title of the tile and the name of its style.
func (t *tile) heading() string {
	if t.title == "" || t.title == t.style.Name {
		return t.style.Name
	}
	return t.title + " · " + t.style.Name
}

// drawTile draws one tile with its top left corner at x, y.
func drawTile(o out, t *tile, lines [][]segment, x, y, w, h float64) {
	bg := hex(t.style.Background(), "#ffffff")
	fg := hex(t.style.Default.Fg, "#000000")
	o.printf(`<g><rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="4" fill="%s"/>`+"\n", x, y, w, h, bg)
	o.printf(`<text x="%.1f" y="%.1f" fill="%s" opacity="0.6" xml:space="preserve">%s</text>`+"\n", x+pad, y+pad+fontSize, fg, html.EscapeString(t.heading()))
	top := y + pad + titleSize
	for li, line := range lines {
		base := top + float64(li*lineHeight) + fontSize
		o.printf(`<text y="%.1f" xml:space="preserve">`, base)
		for _, r := range line {
			e := t.style.Default
			if r.name.capture != "" {
				e = t.style.LookupLanguage(r.name.capture, r.name.language)
			}
			attrs := fmt.Sprintf(`fill="%s"`, hex(e.Fg, fg))
			if r.lineNumber {
				attrs += ` opacity="0.5"`
			}
			if e.Bold {
				attrs += ` font-weight="bold"`
			}
			if e.Italic {
				attrs += ` font-style="italic"`
			}
			if e.Underline {
				attrs += ` text-decoration="underline"`
			}
			o.printf(`<tspan x="%.1f" %s>%s</tspan>`, x+pad+float64(r.col)*charWidth, attrs, html.EscapeString(r.text))
		}
		o.str("</text>\n")
		for _, r := range line {
			if r.err {
				x0 := x + pad + float64(r.col)*charWidth
				x1 := x0 + float64(max(1, utf8.RuneCountInString(r.text)))*charWidth
				o.printf(`<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#ff0000" stroke-width="2"/>`+"\n", x0, base+3, x1, base+3)
			}
		}
	}
	o.str("</g>\n")
}
