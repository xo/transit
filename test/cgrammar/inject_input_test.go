package cgrammar

import (
	"context"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"testing"
	"unicode/utf8"

	"github.com/xo/transit"
)

// injectSample is a text with injections, combined injections and text that
// is not ASCII, with the name of its root language and the languages that it
// needs.
type injectSample struct {
	name      string
	root      string
	text      string
	languages []OracleLanguage
}

// injectSamples returns the texts of sample_sources of
// crates/cli/src/tests/highlight_test.rs: jquery.js, weird-exprs.rs, a text
// of EJS and a short text of JavaScript.
func injectSamples(t *testing.T, root, cache string) []injectSample {
	t.Helper()
	example := func(language, file string) string {
		dir, _ := grammarDirs(cache, fixtureByName(t, root, language))
		b, err := os.ReadFile(filepath.Join(dir, "examples", file))
		if err != nil {
			t.Fatal(err)
		}
		return string(b)
	}
	snippet := strings.Join([]string{
		"console.log(FOO_BAR, require('y'));",
		"const ü = function() {};",
		"x = ü; // 😀",
		"html`<b>${x}</b>`;",
	}, "\n")

	// The EJS configuration of upstream reads injections-ejs.scm.
	ejs := oracleLanguages(t, root, cache, "embedded_template", "html", "javascript", "css")
	dir, _ := grammarDirs(cache, fixtureByName(t, root, "embedded_template"))
	b, err := os.ReadFile(filepath.Join(dir, "queries", "injections-ejs.scm"))
	if err != nil {
		t.Fatal(err)
	}
	ejs[0].Injections = string(b)

	javascript := injectLanguages(t, root, cache, "javascript")
	return []injectSample{
		{"jquery.js", "javascript", example("javascript", "jquery.js"), javascript},
		{"weird-exprs.rs", "rust", example("rust", "weird-exprs.rs"), injectLanguages(t, root, cache, "rust")},
		{"ejs", "embedded_template", "<div><% foo() %></div><script> bar() </script>", ejs},
		{"snippet", "javascript", snippet, javascript},
	}
}

// chunkedInput is text split into chunks like a rope's, each ending at a
// character boundary. It is ChunkedSource of
// crates/cli/src/tests/highlight_test.rs.
type chunkedInput struct {
	text []byte
	// bounds holds the start of each chunk, then the end of the text.
	bounds []int
}

// ReadAt returns the text from offset to the end of its chunk.
func (c chunkedInput) ReadAt(offset int, _ transit.Point) []byte {
	if offset >= len(c.text) {
		return nil
	}
	i := sort.Search(len(c.bounds), func(i int) bool { return c.bounds[i] > offset })
	return c.text[offset:c.bounds[i]]
}

// chunkBounds returns the chunk boundaries of text, at least chunkLen bytes
// apart. It is chunk_bounds of crates/cli/src/tests/highlight_test.rs, for
// UTF-8.
func chunkBounds(text string, chunkLen int) []int {
	bounds := []int{0}
	end := 0
	for _, c := range text {
		end += utf8.RuneLen(c)
		if end-bounds[len(bounds)-1] >= chunkLen {
			bounds = append(bounds, end)
		}
	}
	if bounds[len(bounds)-1] < end {
		bounds = append(bounds, end)
	}
	return bounds
}

// TestInjectLayersInputMatchOracle gives the samples of upstream to
// LayersInput in chunks of 1, 3 and 64 bytes, and to the oracle in the same
// chunks, and compares the layers. It also makes sure that the layers are
// the layers of Layers. It follows test_highlighting_chunked_source of
// upstream, for UTF-8.
func TestInjectLayersInputMatchOracle(t *testing.T) {
	t.Parallel()
	oracle, root, cache := oracleSetup(t)
	for _, s := range injectSamples(t, root, cache) {
		t.Run(s.name, func(t *testing.T) {
			t.Parallel()
			v := injectVariant{configs: goInjectConfigs(t, s.languages, false)}
			p := transit.NewParser()
			layers, err := v.configs[s.root].Layers(context.Background(), p, []byte(s.text), v.lookup)
			if err != nil {
				t.Fatal(err)
			}
			whole := describeGoLayers(layers)
			for _, n := range []int{1, 3, 64} {
				oracleLayers, err := RunOracle(context.Background(), oracle, OracleInput{
					Languages: s.languages,
					Root:      s.root,
					Source:    s.text,
					ChunkLen:  n,
				})
				if err != nil {
					t.Fatal(err)
				}
				want := describeOracleLayers(oracleLayers)
				in := chunkedInput{text: []byte(s.text), bounds: chunkBounds(s.text, n)}
				layers, err := v.configs[s.root].LayersInput(context.Background(), p, in, v.lookup)
				if err != nil {
					t.Fatal(err)
				}
				got := describeGoLayers(layers)
				if got != want {
					t.Errorf("chunks of %d: the layers differ:\nupstream:\n%s\ninject:\n%s", n, want, got)
				}
				if got != whole {
					t.Errorf("chunks of %d: the layers are not the layers of Layers:\nLayers:\n%s\nLayersInput:\n%s", n, whole, got)
				}
				if n == 1 {
					t.Logf("%d layers", len(layers))
				}
			}
		})
	}
}
