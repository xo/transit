package inject_test

import (
	"context"
	"fmt"
	"strings"
	"testing"

	"github.com/xo/transit"
	"github.com/xo/transit/inject"
)

// chunkInput gives a text in chunks of n bytes, and it reuses one buffer for
// each chunk, as the parser allows (transit.Input).
type chunkInput struct {
	text []byte
	n    int
	buf  []byte
}

// ReadAt returns a copy of the chunk at offset, in the buffer of the input.
func (c *chunkInput) ReadAt(offset int, _ transit.Point) []byte {
	if offset >= len(c.text) {
		return nil
	}
	c.buf = append(c.buf[:0], c.text[offset:min(offset+c.n, len(c.text))]...)
	return c.buf
}

// describeLayers writes the name, the depth, the ranges, the tree and the
// text of each layer.
func describeLayers(layers []inject.Layer) string {
	var b strings.Builder
	for _, l := range layers {
		fmt.Fprintf(&b, "%s depth %d ranges %v\n  %s\n  %q\n", l.Name, l.Depth, l.Ranges, l.Tree.RootNode(), l.Text)
	}
	return b.String()
}

// TestLayersInput makes sure that LayersInput gives the layers of Layers
// for a text in chunks of several lengths, with and without a replacer. It
// follows test_highlighting_chunked_source of upstream.
func TestLayersInput(t *testing.T) {
	t.Parallel()
	host := testConfig(t, hostGrammar, "host", hostInjections)
	sql := testConfig(t, sqlGrammar, "sql", "")
	lookup := func(name string) (*inject.Config, bool) { return sql, name == "sql" }
	src := []byte("select * from :tbl\nwhere id = :id;\nb :cd;\n") //nolint:unqueryvet // the text is an input to parse
	for _, opts := range [][]inject.Option{nil, {inject.WithReplacer(placeholder)}} {
		p := transit.NewParser()
		layers, err := host.Layers(context.Background(), p, src, lookup, opts...)
		if err != nil {
			t.Fatal(err)
		}
		want := describeLayers(layers)
		if len(layers) != 3 {
			t.Fatalf("expected 3 layers, got:\n%s", want)
		}
		for _, n := range []int{1, 3, 64} {
			layers, err := host.LayersInput(context.Background(), p, &chunkInput{text: src, n: n}, lookup, opts...)
			if err != nil {
				t.Fatal(err)
			}
			if got := describeLayers(layers); got != want {
				t.Errorf("with %d options, chunks of %d: the layers are:\n%s\nand want:\n%s", len(opts), n, got, want)
			}
		}
	}
}
