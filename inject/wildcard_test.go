package inject_test

import (
	"context"
	"slices"
	"strings"
	"testing"

	"github.com/xo/transit"
	"github.com/xo/transit/inject"
)

// TestCombinedWildcard makes sure that an injection pattern that starts with
// _ and sets injection.combined works. The package disables such a pattern in
// one of its queries. In upstream, that query then reads outside its table of
// patterns when no other pattern is left (D174).
func TestCombinedWildcard(t *testing.T) {
	t.Parallel()
	const combined = `((_ (word) @injection.content)
  (#set! injection.language "sql")
  (#set! injection.combined))`
	const single = `((name) @injection.content
  (#set! injection.language "sql"))`
	sql := testConfig(t, sqlGrammar, "sql", "")
	lookup := func(name string) (*inject.Config, bool) { return sql, name == "sql" }
	src := []byte("select a from :tbl; drop :x;")
	for _, test := range []struct {
		name, injections string
		want             []string
	}{
		{"one pattern", combined, []string{"sql: select a from drop"}},
		{"with another pattern", combined + single, []string{"sql: select a from drop", "sql: tbl", "sql: x"}},
	} {
		t.Run(test.name, func(t *testing.T) {
			t.Parallel()
			host := testConfig(t, hostGrammar, "host", test.injections)
			layers, err := host.Layers(context.Background(), transit.NewParser(), src, lookup)
			if err != nil {
				t.Fatal(err)
			}
			var got []string
			for _, l := range layers[1:] {
				words := []string{l.Name + ":"}
				for _, r := range l.Ranges {
					words = append(words, string(src[r.StartByte:r.EndByte]))
				}
				got = append(got, strings.Join(words, " "))
			}
			if !slices.Equal(got, test.want) {
				t.Errorf("the injected layers are %q, want %q", got, test.want)
			}
		})
	}
}
