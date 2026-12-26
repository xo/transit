//go:build !race

package main

import (
	"testing"
	"time"

	"github.com/xo/transit"
)

// TestQueryTime makes sure that no language needs much more time than the
// others to compile its queries. The limit is a share of the time of all
// languages, so it holds on a slow computer. The test is not parallel,
// because other tests change the times. The race detector makes it ten times
// slower and finds nothing more in it, so the test does not run with it.
func TestQueryTime(t *testing.T) {
	compile := func(l *language) time.Duration {
		grammar := l.grammar()
		var d time.Duration
		for _, files := range [][]string{l.highlights, l.injections} {
			text, err := l.readQueries(files)
			if err != nil {
				t.Fatalf("reading the queries of %s: %v", l.name, err)
			}
			start := time.Now()
			if _, err := transit.NewQuery(grammar, text); err != nil {
				t.Fatalf("compiling the queries of %s: %v", l.name, err)
			}
			d += time.Since(start)
		}
		return d
	}
	var total time.Duration
	times := make([]time.Duration, len(languages))
	for i := range languages {
		times[i] = compile(languages[i])
		total += times[i]
	}
	const share = 7
	for i, d := range times {
		// another program can make one measurement slow, so measure again
		for n := 0; n < 4 && d > total/share; n++ {
			d = min(d, compile(languages[i]))
		}
		if d > total/share {
			t.Errorf("the queries of %s take %v to compile, more than 1/%d of the %v of all languages; docs/GRAMMAR.md says how to write a fast pattern",
				languages[i].name, d, share, total)
		}
	}
	t.Logf("the queries of %d languages take %v", len(languages), total)
}
