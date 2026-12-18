package postgres

import (
	"context"
	"testing"

	"github.com/xo/transit"
)

// TestReplacer gives the replacer the first string of a text, and compares
// what it returns. It replaces only the body of a function or of a DO block
// in single quotes with a quote in it.
func TestReplacer(t *testing.T) {
	t.Parallel()
	p := transit.NewParser()
	if err := p.SetLanguage(Language()); err != nil {
		t.Fatal(err)
	}
	for _, test := range []struct {
		src, want string
		ok        bool
	}{
		{`DO 'BEGIN RAISE NOTICE ''hi''; END';`, `'BEGIN RAISE NOTICE ' hi' ; END'`, true},
		{`DO 'SELECT ''''''''';`, `'SELECT ''''    '`, true},
		{`DO 'BEGIN NULL; END';`, "", false},
		{`DO E'BEGIN RAISE NOTICE ''hi''; END';`, "", false},
		{`SELECT 'it''s';`, "", false},
	} {
		src := []byte(test.src)
		tree, err := p.Parse(context.Background(), src, nil)
		if err != nil {
			t.Fatal(err)
		}
		n, ok := firstString(tree.RootNode())
		if !ok {
			t.Fatalf("%s: no string in %s", test.src, tree.RootNode())
		}
		got, ok := Replacer("plpgsql", n, src)
		if ok != test.ok || string(got) != test.want {
			t.Errorf("%s: the replacer gives %q and %t, and want %q and %t", test.src, got, ok, test.want, test.ok)
		}
	}
}

// firstString returns the first node string under n.
func firstString(n transit.Node) (transit.Node, bool) {
	if n.KindID() == SymString {
		return n, true
	}
	for i := range n.ChildCount() {
		c, _ := n.Child(i)
		if s, ok := firstString(c); ok {
			return s, true
		}
	}
	return transit.Node{}, false
}
