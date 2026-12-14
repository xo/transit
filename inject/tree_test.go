package inject_test

import (
	"context"
	"errors"
	"strings"
	"testing"

	"github.com/xo/transit"
	"github.com/xo/transit/inject"
)

// TestWithTree makes sure that a tree that is already parsed gives the
// layers of a parse, that a tree of another language is an error, and that
// the included ranges of the tree bound the injections. It follows
// test_highlighting_existing_tree and
// test_highlighting_existing_tree_with_included_ranges of upstream.
func TestWithTree(t *testing.T) {
	t.Parallel()
	host := testConfig(t, hostGrammar, "host", hostInjections)
	sql := testConfig(t, sqlGrammar, "sql", "")
	lookup := func(name string) (*inject.Config, bool) { return sql, name == "sql" }
	src := []byte("select * from :tbl\nwhere id = :id;\nb :cd;\n") //nolint:unqueryvet // the text is an input to parse
	ctx := context.Background()
	p := transit.NewParser()

	for _, opts := range [][]inject.Option{nil, {inject.WithReplacer(placeholder)}} {
		layers, err := host.Layers(ctx, p, src, lookup, opts...)
		if err != nil {
			t.Fatal(err)
		}
		want := describeLayers(layers)
		if err := p.SetLanguage(host.Language()); err != nil {
			t.Fatal(err)
		}
		tree, err := p.Parse(ctx, src, nil)
		if err != nil {
			t.Fatal(err)
		}
		layers, err = host.Layers(ctx, p, src, lookup, append(opts, inject.WithTree(tree))...)
		if err != nil {
			t.Fatal(err)
		}
		if got := describeLayers(layers); got != want {
			t.Errorf("with %d options: the layers of the tree are:\n%s\nand want:\n%s", len(opts), got, want)
		}
		if layers[0].Tree == tree {
			t.Errorf("the root layer holds the tree, and not a copy")
		}
	}

	if err := p.SetLanguage(sql.Language()); err != nil {
		t.Fatal(err)
	}
	tree, err := p.Parse(ctx, src, nil)
	if err != nil {
		t.Fatal(err)
	}
	layers, err := host.Layers(ctx, p, src, lookup, inject.WithTree(tree))
	if !errors.Is(err, inject.ErrLanguageMismatch) || layers != nil {
		t.Errorf("with a tree of sql, Layers gives %d layers and %v", len(layers), err)
	}

	// The tree leaves out " :id", so the sql layer leaves it out too.
	gap := strings.Index(string(src), " :id")
	r := func(start, end int, startPoint, endPoint transit.Point) transit.Range {
		return transit.Range{StartByte: start, EndByte: end, StartPoint: startPoint, EndPoint: endPoint}
	}
	ranges := []transit.Range{
		r(0, gap, transit.Point{}, transit.Point{Row: 1, Column: 10}),
		r(gap+4, len(src), transit.Point{Row: 1, Column: 14}, transit.Point{Row: 3, Column: 0}),
	}
	if err := p.SetLanguage(host.Language()); err != nil {
		t.Fatal(err)
	}
	if err := p.SetIncludedRanges(ranges); err != nil {
		t.Fatal(err)
	}
	tree, err = p.Parse(ctx, src, nil)
	if err != nil {
		t.Fatal(err)
	}
	if err := p.SetIncludedRanges(nil); err != nil {
		t.Fatal(err)
	}
	layers, err = host.Layers(ctx, p, src, lookup, inject.WithTree(tree))
	if err != nil {
		t.Fatal(err)
	}
	if len(layers) != 3 || len(layers[0].Ranges) != 2 || len(layers[1].Ranges) != 2 ||
		layers[1].Ranges[0].EndByte != gap || layers[1].Ranges[1].StartByte != gap+4 {
		t.Errorf("with the included ranges, the layers are:\n%s", describeLayers(layers))
	}
}
