package inject_test

import (
	"context"
	"testing"

	"github.com/xo/transit"
	"github.com/xo/transit/inject"
)

// quoteGrammar is a small grammar of words and quoted strings, as a
// statement such as exec 'select * from t'.
const quoteGrammar = `{
  "name": "quote",
  "rules": {
    "source": {"type": "REPEAT", "content": {"type": "CHOICE", "members": [
      {"type": "SYMBOL", "name": "word"},
      {"type": "SYMBOL", "name": "string"}
    ]}},
    "word": {"type": "PATTERN", "value": "[a-z]+"},
    "string": {"type": "PATTERN", "value": "'[^']*'"}
  },
  "extras": [{"type": "PATTERN", "value": "\\s"}]
}`

// quoteInjections gives the text of a string, without its quotes, to sql.
const quoteInjections = `((string) @injection.content
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "sql"))`

// TestWithOffset parses the layer of a quoted string with and without the
// option. With it, the sql layer parses the text inside the quotes. Without
// it, the layer parses the whole string, as the highlighter of upstream
// does.
func TestWithOffset(t *testing.T) {
	t.Parallel()
	host := testConfig(t, quoteGrammar, "quote", quoteInjections)
	sql := testConfig(t, sqlGrammar, "sql", "")
	lookup := func(name string) (*inject.Config, bool) { return sql, name == "sql" }
	src := []byte("exec 'select *'\n")
	for _, test := range []struct {
		name       string
		opts       []inject.Option
		start, end int
		hasError   bool
	}{
		{"without the option", nil, 5, 15, true},
		{"with the option", []inject.Option{inject.WithOffset()}, 6, 14, false},
	} {
		t.Run(test.name, func(t *testing.T) {
			t.Parallel()
			layers, err := host.Layers(context.Background(), transit.NewParser(), src, lookup, test.opts...)
			if err != nil {
				t.Fatal(err)
			}
			if len(layers) != 2 || layers[1].Name != "sql" {
				t.Fatalf("expected the root layer and a sql layer, got %d layers", len(layers))
			}
			r := layers[1].Ranges
			if len(r) != 1 || r[0].StartByte != test.start || r[0].EndByte != test.end {
				t.Errorf("the ranges of the sql layer are %+v, and want %d to %d", r, test.start, test.end)
			}
			if got := layers[1].Tree.RootNode().HasError(); got != test.hasError {
				t.Errorf("the sql layer has an error: %t, and want %t", got, test.hasError)
			}
		})
	}
}
