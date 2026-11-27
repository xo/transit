package golang_test

import (
	"context"
	"fmt"
	"log"
	"strings"

	"github.com/xo/transit"
	golang "github.com/xo/transit/grammars/go"
	"github.com/xo/transit/styles"
)

// highlights parses src and runs the highlight query of the package on its
// tree. It calls f with the capture name and the node of each capture, in
// the order of the text.
func highlights(src []byte, f func(name string, n transit.Node)) {
	parser := transit.NewParser()
	if err := parser.SetLanguage(golang.Language()); err != nil {
		log.Fatal(err)
	}
	tree, err := parser.Parse(context.Background(), src, nil)
	if err != nil {
		log.Fatal(err)
	}
	text, err := golang.Queries.ReadFile("queries/highlights.scm")
	if err != nil {
		log.Fatal(err)
	}
	query, err := transit.NewQuery(golang.Language(), string(text))
	if err != nil {
		log.Fatal(err)
	}
	names := query.CaptureNames()
	cursor := transit.NewQueryCursor()
	for m, i := range cursor.Captures(context.Background(), query, tree.RootNode(), src) {
		c := m.Captures[i]
		f(names[c.Index], c.Node)
	}
}

// This example highlights Go code with the highlight query of the package,
// and gives each capture the color of the style onedark of the module
// styles. A capture name that the style does not give takes the entry of
// its longest prefix. A node can have more than one capture, such as Area,
// and a highlighter uses the first one.
func Example_highlight() {
	src := []byte(`func (c Circle) Area() float64 { return math.Pi * c.R * c.R }`)
	parser := transit.NewParser()
	if err := parser.SetLanguage(golang.Language()); err != nil {
		log.Fatal(err)
	}
	tree, err := parser.Parse(context.Background(), src, nil)
	if err != nil {
		log.Fatal(err)
	}
	text, err := golang.Queries.ReadFile("queries/highlights.scm")
	if err != nil {
		log.Fatal(err)
	}
	query, err := transit.NewQuery(golang.Language(), string(text))
	if err != nil {
		log.Fatal(err)
	}
	style, ok := styles.Get("onedark")
	if !ok {
		log.Fatal("no style onedark")
	}
	names := query.CaptureNames()
	cursor := transit.NewQueryCursor()
	for m, i := range cursor.Captures(context.Background(), query, tree.RootNode(), src) {
		c := m.Captures[i]
		name := names[c.Index]
		fmt.Printf("%-16s %-8s %s\n", name, c.Node.Text(src), style.Lookup(name).Fg)
	}
	// Output:
	// keyword          func     #c678dd
	// variable         c        #e06c75
	// type             Circle   #e5c07b
	// function.method  Area     #61afef
	// property         Area     #e06c75
	// type             float64  #e5c07b
	// keyword          return   #c678dd
	// variable         math     #e06c75
	// property         Pi       #e06c75
	// operator         *        #56b6c2
	// variable         c        #e06c75
	// property         R        #e06c75
	// operator         *        #56b6c2
	// variable         c        #e06c75
	// property         R        #e06c75
}

// This example writes Go code to a terminal in the colors of a style. It
// gives the first capture of each node the 24-bit color of its entry, with
// the escape sequences of ANSI, and it writes the text between the captures
// with no color. A terminal of 256 colors needs Color.To256.
func Example_ansi() {
	src := []byte(`x := "hi" // greet`)
	style, ok := styles.Get("onedark")
	if !ok {
		log.Fatal("no style onedark")
	}
	var b strings.Builder
	end := 0
	highlights(src, func(name string, n transit.Node) {
		if n.StartByte() < end {
			return // a node that an earlier capture colored
		}
		b.Write(src[end:n.StartByte()])
		if fg := style.Lookup(name).Fg; fg.IsSet() {
			r, g, bl := fg.RGB()
			fmt.Fprintf(&b, "\x1b[38;2;%d;%d;%dm%s\x1b[0m", r, g, bl, n.Text(src))
		} else {
			b.WriteString(n.Text(src))
		}
		end = n.EndByte()
	})
	b.Write(src[end:])
	fmt.Printf("%q\n", b.String())
	// Output:
	// "\x1b[38;2;224;108;117mx\x1b[0m \x1b[38;2;86;182;194m:=\x1b[0m \x1b[38;2;152;195;121m\"hi\"\x1b[0m \x1b[38;2;127;132;142m// greet\x1b[0m"
}
