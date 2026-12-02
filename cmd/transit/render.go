package main

import (
	"bufio"
	"fmt"
	"html"
	"io"
	"strconv"
	"strings"

	"github.com/xo/transit/styles"
)

// tabStop is the distance between the stops of a tab in a terminal.
const tabStop = 8

// The depths of the colors of a terminal.
const (
	depthTrueColor = 24
	depth256       = 256
	depth16        = 16
)

// renderer writes highlighted text in a style, to a terminal, as an HTML
// page or as an SVG image.
type renderer struct {
	style *styles.Style
	// format is formatTerminal, formatHTML or formatSVG.
	format string
	// columns is the number of columns of the tiles of an SVG image.
	columns int
	// tiles holds the sections of an SVG image, which end draws.
	tiles []tile
	// color writes the escapes of a terminal. Without it, the text is plain.
	color bool
	// depth is the depth of the colors of the terminal: depthTrueColor,
	// depth256 or depth16.
	depth int
	// lineNumbers writes the number of each line before it.
	lineNumbers bool
	// background paints the background of the style, and the color of the
	// text that no capture names.
	background bool
}

// out is a buffered writer. A bufio.Writer keeps the first error of a write,
// and Flush returns it, so the methods of out drop the error of each write,
// and flush returns it.
type out struct {
	w *bufio.Writer
}

// newOut returns an out that writes to w.
func newOut(w io.Writer) out {
	return out{bufio.NewWriter(w)}
}

// str writes a string.
func (o out) str(s string) {
	_, _ = o.w.WriteString(s)
}

// byte writes a byte.
func (o out) byte(c byte) {
	_ = o.w.WriteByte(c)
}

// printf writes a formatted string.
func (o out) printf(format string, args ...any) {
	_, _ = fmt.Fprintf(o.w, format, args...)
}

// flush writes what is in the buffer, and returns the first error of a
// write.
func (o out) flush() error {
	return o.w.Flush()
}

// begin writes what comes before the sections of an HTML page.
func (r *renderer) begin(w io.Writer, title string) error {
	if r.format != formatHTML {
		return nil
	}
	o := newOut(w)
	o.printf("<!DOCTYPE html>\n<html>\n<head>\n<meta charset=\"utf-8\">\n<title>%s</title>\n", html.EscapeString(title))
	o.printf("<style>\nbody { margin: 0; }\npre { margin: 0; padding: 1em; %s}\nh2 { font: bold 1em sans-serif; margin: 1em; }\n.ln { opacity: 0.5; user-select: none; }\n</style>\n</head>\n<body>\n", r.cssOf(r.style.Default, true))
	return o.flush()
}

// end writes what comes after the sections of an HTML page, or the SVG
// image of the sections.
func (r *renderer) end(w io.Writer) error {
	o := newOut(w)
	switch r.format {
	case formatHTML:
		o.str("</body>\n</html>\n")
	case formatSVG:
		drawSheet(o, r.tiles, r.columns)
	}
	return o.flush()
}

// section writes src with the capture name of each byte in names. errs
// reports whether each byte is in an ERROR or a MISSING node, and an SVG
// image marks it. A title that is not empty comes before the text, as
// preview writes the name of each sample and of each style. An SVG image
// keeps the section until end.
func (r *renderer) section(w io.Writer, title string, src []byte, names []mark, errs []bool) error {
	o := newOut(w)
	switch r.format {
	case formatHTML:
		r.htmlSection(o, r.heading(title), src, names)
	case formatSVG:
		if errs == nil {
			errs = make([]bool, len(src))
		}
		r.tiles = append(r.tiles, tile{title: title, style: r.style, src: src, names: names, errs: errs, lineNumbers: r.lineNumbers})
	default:
		r.terminalSection(o, r.heading(title), src, names)
	}
	return o.flush()
}

// heading returns the heading of a section with a title, or "" for none.
func (r *renderer) heading(title string) string {
	if title == "" {
		return ""
	}
	return title + " in " + r.style.Name
}

// terminalSection writes a section with the escapes of a terminal.
func (r *renderer) terminalSection(w out, heading string, src []byte, names []mark) {
	if heading != "" {
		if r.color {
			w.str("\x1b[1m" + heading + "\x1b[0m\n")
		} else {
			w.str(heading + "\n")
		}
	}
	lines := splitLines(src)
	width := len(strconv.Itoa(len(lines)))
	offset := 0
	for n, line := range lines {
		base := r.sgrBase()
		if r.lineNumbers {
			if r.color {
				w.str(base + "\x1b[2m")
			}
			w.printf("%*d ", width, n+1)
			if r.color {
				w.str("\x1b[0m")
			}
		}
		current := ""
		if r.color {
			current = base
			w.str(base)
		}
		// col is the column of the screen, for the stops of a tab
		col := 0
		if r.lineNumbers {
			col = width + 1
		}
		text, newline := strings.CutSuffix(line, "\n")
		for i := 0; i < len(text); {
			name := names[offset+i]
			j := i + 1
			for j < len(text) && names[offset+j] == name {
				j++
			}
			if r.color {
				if escape := r.sgr(name); escape != current {
					if current != "" {
						w.str("\x1b[0m")
					}
					w.str(escape)
					current = escape
				}
			}
			col = writeVisible(w, text[i:j], col, r.color && r.background)
			i = j
		}
		if r.color && r.background {
			// erase to the end of the line in the background of the style
			w.str("\x1b[0m" + base + "\x1b[K\x1b[0m")
		} else if current != "" {
			w.str("\x1b[0m")
		}
		if newline {
			w.str("\n")
		}
		offset += len(line)
	}
}

// writeVisible writes text, with each control character but a tab and a
// carriage return in the caret form, such as ^[ for an escape, so that the
// text cannot drive the terminal. col is the column of the screen where the
// text starts, and writeVisible returns the column after it. With
// expandTabs, a tab becomes spaces up to the next stop of tabStop columns:
// a terminal moves the cursor over a tab and paints no cell, so the
// background of the style would not cover it.
func writeVisible(w out, text string, col int, expandTabs bool) int {
	for _, c := range text {
		switch {
		case c == '\t' && expandTabs:
			n := tabStop - col%tabStop
			w.str(strings.Repeat(" ", n))
			col += n
		case c == '\t':
			w.byte('\t')
			col += tabStop - col%tabStop
		case c == '\r':
			w.byte('\r')
		case c < 0x20:
			w.byte('^')
			w.byte(byte(c) + '@')
			col += 2
		case c == 0x7f:
			w.str("^?")
			col += 2
		default:
			w.str(string(c))
			col++
		}
	}
	return col
}

// splitLines splits src after each newline. The last line has no newline
// when src does not end with one.
func splitLines(src []byte) []string {
	var lines []string
	s := string(src)
	for s != "" {
		i := strings.IndexByte(s, '\n')
		if i < 0 {
			lines = append(lines, s)
			break
		}
		lines = append(lines, s[:i+1])
		s = s[i+1:]
	}
	return lines
}

// lookup returns the entry of a mark in the style, with the entry of its
// language when the style has one.
func (r *renderer) lookup(m mark) styles.Entry {
	return r.style.LookupLanguage(m.capture, m.language)
}

// sgrBase returns the escape of the background of the style and of the
// color of text that no capture names, with --background, or "".
func (r *renderer) sgrBase() string {
	if !r.color || !r.background {
		return ""
	}
	return r.escape(r.style.Default)
}

// sgr returns the escape that selects the entry of a capture name. Text that
// no capture names keeps the colors of the terminal, or with --background
// the colors of the style.
func (r *renderer) sgr(name mark) string {
	if name.capture == "" {
		return r.sgrBase()
	}
	e := r.lookup(name)
	if r.background {
		if !e.Fg.IsSet() {
			e.Fg = r.style.Default.Fg
		}
		if !e.Bg.IsSet() {
			e.Bg = r.style.Default.Bg
		}
	}
	return r.escape(e)
}

// escape returns the escape of an entry, or "" for an entry that sets
// nothing.
func (r *renderer) escape(e styles.Entry) string {
	var codes []string
	if e.Bold {
		codes = append(codes, "1")
	}
	if e.Italic {
		codes = append(codes, "3")
	}
	if e.Underline {
		codes = append(codes, "4")
	}
	codes = r.appendColor(codes, e.Fg, false)
	codes = r.appendColor(codes, e.Bg, true)
	if len(codes) == 0 {
		return ""
	}
	return "\x1b[" + strings.Join(codes, ";") + "m"
}

// appendColor appends the codes of a color, as a foreground or as a
// background, at the depth of the renderer.
func (r *renderer) appendColor(codes []string, c styles.Color, background bool) []string {
	if !c.IsSet() {
		return codes
	}
	switch {
	case r.depth == depthTrueColor:
		red, green, blue := c.RGB()
		layer := "38"
		if background {
			layer = "48"
		}
		return append(codes, fmt.Sprintf("%s;2;%d;%d;%d", layer, red, green, blue))
	case r.depth == depth256 && c.Kind != styles.ColorANSI:
		c = c.To256()
		if background {
			return append(codes, fmt.Sprintf("48;5;%d", c.Value))
		}
		return append(codes, fmt.Sprintf("38;5;%d", c.Value))
	}
	c = c.To16()
	base := uint32(30)
	if background {
		base = 40
	}
	if c.Value >= 8 {
		base += 60 - 8
	}
	return append(codes, strconv.FormatUint(uint64(base+c.Value), 10))
}

// htmlSection writes a section as a heading and a pre element.
func (r *renderer) htmlSection(w out, heading string, src []byte, names []mark) {
	if heading != "" {
		w.printf("<h2>%s</h2>\n", html.EscapeString(heading))
	}
	w.str("<pre><code>")
	lines := splitLines(src)
	width := len(strconv.Itoa(len(lines)))
	offset := 0
	for n, line := range lines {
		if r.lineNumbers {
			w.printf(`<span class="ln">%*d </span>`, width, n+1)
		}
		for i := 0; i < len(line); {
			name := names[offset+i]
			j := i + 1
			for j < len(line) && names[offset+j] == name && line[j] != '\n' {
				j++
			}
			text := html.EscapeString(line[i:j])
			if css := r.cssOf(r.lookup(name), false); name.capture != "" && css != "" {
				w.printf(`<span style="%s">%s</span>`, css, text)
			} else {
				w.str(text)
			}
			i = j
		}
		offset += len(line)
	}
	w.str("</code></pre>\n")
}

// cssOf returns the CSS declarations of an entry. The default entry of the
// style gives the colors of the whole page.
func (r *renderer) cssOf(e styles.Entry, page bool) string {
	var b strings.Builder
	if e.Fg.IsSet() {
		red, green, blue := e.Fg.RGB()
		fmt.Fprintf(&b, "color: #%02x%02x%02x; ", red, green, blue)
	}
	if e.Bg.IsSet() {
		red, green, blue := e.Bg.RGB()
		fmt.Fprintf(&b, "background-color: #%02x%02x%02x; ", red, green, blue)
	}
	if e.Bold {
		b.WriteString("font-weight: bold; ")
	}
	if e.Italic {
		b.WriteString("font-style: italic; ")
	}
	if e.Underline {
		b.WriteString("text-decoration: underline; ")
	}
	if page {
		return b.String()
	}
	return strings.TrimSpace(b.String())
}
