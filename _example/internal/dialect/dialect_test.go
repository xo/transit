package dialect

import (
	"context"
	"slices"
	"testing"

	"github.com/xo/transit"
)

// TestLayersPostgresBody makes sure that the body of a DO block or of a
// function of PostgreSQL is a layer of plpgsql, in dollar quotes and in
// single quotes, and that no layer has an error. In single quotes, each
// quote of the body is doubled, so the layer of plpgsql reads the body
// without an error only with the replacer of postgres (D165). The variable
// of usql gets its placeholder too.
func TestLayersPostgresBody(t *testing.T) {
	t.Parallel()
	d, ok := Get("postgres")
	if !ok {
		t.Fatal("no dialect postgres")
	}
	i, err := NewInjector(d)
	if err != nil {
		t.Fatal(err)
	}
	for _, src := range []string{
		"DO $$BEGIN RAISE NOTICE 'hi'; END$$;",
		"DO 'BEGIN RAISE NOTICE ''hi %'', 1; END';",
		"CREATE FUNCTION f() RETURNS text AS 'BEGIN RETURN ''it''''s''; END' LANGUAGE plpgsql;",
		"select :'name';\nDO 'BEGIN PERFORM 1; END';",
	} {
		layers, err := i.Layers(context.Background(), transit.NewParser(), []byte(src))
		if err != nil {
			t.Fatal(err)
		}
		names := make([]string, 0, len(layers))
		for _, l := range layers {
			names = append(names, l.Name)
			if root := l.Tree.RootNode(); root.HasError() {
				t.Errorf("%q: the layer %s has an error: %s", src, l.Name, root)
			}
		}
		if !slices.Contains(names, "plpgsql") {
			t.Errorf("%q: no layer of plpgsql in %q", src, names)
		}
	}
}

// TestLayersOtherDialect makes sure that a dialect whose SQL grammar embeds
// no grammar of the repository gives only the usql layer and a layer of
// each statement.
func TestLayersOtherDialect(t *testing.T) {
	t.Parallel()
	d, ok := Get("mysql")
	if !ok {
		t.Fatal("no dialect mysql")
	}
	i, err := NewInjector(d)
	if err != nil {
		t.Fatal(err)
	}
	layers, err := i.Layers(context.Background(), transit.NewParser(), []byte("select :id; select 2;"))
	if err != nil {
		t.Fatal(err)
	}
	names := make([]string, 0, len(layers))
	for _, l := range layers {
		names = append(names, l.Name)
	}
	if want := []string{"usql", "sql", "sql"}; !slices.Equal(names, want) {
		t.Errorf("the layers are %q, and want %q", names, want)
	}
}
