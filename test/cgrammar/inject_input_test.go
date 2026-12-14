package cgrammar

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"strings"
	"testing"
	"unicode/utf8"

	"github.com/xo/transit"
	"github.com/xo/transit/inject"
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

	javascript := javascriptLanguages(t, root, cache)
	return []injectSample{
		{"jquery.js", "javascript", example("javascript", "jquery.js"), javascript},
		{"weird-exprs.rs", "rust", example("rust", "weird-exprs.rs"), injectLanguages(t, root, cache, "rust")},
		{"ejs", "embedded_template", "<div><% foo() %></div><script> bar() </script>", ejs},
		{"snippet", "javascript", snippet, javascript},
	}
}

// javascriptLanguages returns the languages of JavaScript and of its
// injections, with html and css. The injection query of JavaScript takes the
// name of the language of a template string from the tag, such as html, so
// injectLanguages does not find html.
func javascriptLanguages(t *testing.T, root, cache string) []OracleLanguage {
	t.Helper()
	languages := injectLanguages(t, root, cache, "javascript")
	for _, name := range []string{"html", "css"} {
		if !slices.ContainsFunc(languages, func(l OracleLanguage) bool { return l.Name == name }) {
			languages = append(languages, oracleLanguages(t, root, cache, name)...)
		}
	}
	return languages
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
					t.Errorf("chunks of %d: LayersInput does not give the layers of Layers:\nwhole text:\n%s\nchunks:\n%s", n, whole, got)
				}
				if n == 1 {
					t.Logf("%d layers", len(layers))
				}
			}
		})
	}
}

// TestInjectWithTreeMatchOracle parses the samples of upstream with the root
// language first, gives the tree to Layers with WithTree and to the oracle,
// and compares the layers. It also makes sure that the layers are the layers
// of Layers with no tree, and that a tree of another language gives
// ErrLanguageMismatch. It follows test_highlighting_existing_tree of
// upstream, for UTF-8.
func TestInjectWithTreeMatchOracle(t *testing.T) {
	t.Parallel()
	oracle, root, cache := oracleSetup(t)
	for _, s := range injectSamples(t, root, cache) {
		t.Run(s.name, func(t *testing.T) {
			t.Parallel()
			v := injectVariant{configs: goInjectConfigs(t, s.languages, false)}
			config := v.configs[s.root]
			p := transit.NewParser()
			layers, err := config.Layers(context.Background(), p, []byte(s.text), v.lookup)
			if err != nil {
				t.Fatal(err)
			}
			whole := describeGoLayers(layers)
			oracleLayers, err := RunOracle(context.Background(), oracle, OracleInput{
				Languages: s.languages,
				Root:      s.root,
				Source:    s.text,
				Tree:      true,
			})
			if err != nil {
				t.Fatal(err)
			}
			want := describeOracleLayers(oracleLayers)
			if err := p.SetLanguage(config.Language()); err != nil {
				t.Fatal(err)
			}
			tree, err := p.Parse(context.Background(), []byte(s.text), nil)
			if err != nil {
				t.Fatal(err)
			}
			layers, err = config.Layers(context.Background(), p, []byte(s.text), v.lookup, inject.WithTree(tree))
			if err != nil {
				t.Fatal(err)
			}
			got := describeGoLayers(layers)
			if got != want {
				t.Errorf("the layers differ:\nupstream:\n%s\ninject:\n%s", want, got)
			}
			if got != whole {
				t.Errorf("the layers are not the layers of Layers with no tree:\nno tree:\n%s\nWithTree:\n%s", whole, got)
			}
		})
	}

	t.Run("mismatch", func(t *testing.T) {
		t.Parallel()
		languages := injectLanguages(t, root, cache, "javascript")
		v := injectVariant{configs: goInjectConfigs(t, append(languages, oracleLanguages(t, root, cache, "rust")...), false)}
		p := transit.NewParser()
		if err := p.SetLanguage(v.configs["rust"].Language()); err != nil {
			t.Fatal(err)
		}
		tree, err := p.Parse(context.Background(), []byte("x"), nil)
		if err != nil {
			t.Fatal(err)
		}
		layers, err := v.configs["javascript"].Layers(context.Background(), p, []byte("x"), v.lookup, inject.WithTree(tree))
		if !errors.Is(err, inject.ErrLanguageMismatch) || layers != nil {
			t.Errorf("with a tree of rust, Layers gives %d layers and %v", len(layers), err)
		}
	})
}

// TestInjectWithTreeIncludedRanges gives Layers and the oracle a tree of
// JavaScript whose included ranges leave out a part of a template string,
// and compares the layers. The layer of HTML leaves out that part too. It
// follows test_highlighting_existing_tree_with_included_ranges of upstream.
func TestInjectWithTreeIncludedRanges(t *testing.T) {
	t.Parallel()
	oracle, root, cache := oracleSetup(t)
	languages := javascriptLanguages(t, root, cache)
	v := injectVariant{configs: goInjectConfigs(t, languages, false)}
	config := v.configs["javascript"]
	source := "html`<b><i></b>`;"
	gap := strings.Index(source, "<i>")
	ranges := []transit.Range{
		{StartByte: 0, EndByte: gap, StartPoint: transit.Point{}, EndPoint: transit.Point{Column: gap}},
		{StartByte: gap + 3, EndByte: len(source), StartPoint: transit.Point{Column: gap + 3}, EndPoint: transit.Point{Column: len(source)}},
	}
	var oracleRanges []OracleRange
	for _, r := range ranges {
		oracleRanges = append(oracleRanges, OracleRange{
			StartByte:  uint64(r.StartByte),
			EndByte:    uint64(r.EndByte),
			StartPoint: OraclePoint{Row: uint64(r.StartPoint.Row), Column: uint64(r.StartPoint.Column)},
			EndPoint:   OraclePoint{Row: uint64(r.EndPoint.Row), Column: uint64(r.EndPoint.Column)},
		})
	}
	oracleLayers, err := RunOracle(context.Background(), oracle, OracleInput{
		Languages:      languages,
		Root:           "javascript",
		Source:         source,
		Tree:           true,
		IncludedRanges: oracleRanges,
	})
	if err != nil {
		t.Fatal(err)
	}
	want := describeOracleLayers(oracleLayers)

	p := transit.NewParser()
	if err := p.SetLanguage(config.Language()); err != nil {
		t.Fatal(err)
	}
	if err := p.SetIncludedRanges(ranges); err != nil {
		t.Fatal(err)
	}
	tree, err := p.Parse(context.Background(), []byte(source), nil)
	if err != nil {
		t.Fatal(err)
	}
	layers, err := config.Layers(context.Background(), p, []byte(source), v.lookup, inject.WithTree(tree))
	if err != nil {
		t.Fatal(err)
	}
	got := describeGoLayers(layers)
	if got != want {
		t.Errorf("the layers differ:\nupstream:\n%s\ninject:\n%s", want, got)
	}
	if len(layers) != 2 || layers[1].Config.Name() != "html" || len(layers[1].Ranges) != 2 ||
		layers[1].Ranges[0].EndByte != gap || layers[1].Ranges[1].StartByte != gap+3 {
		t.Errorf("the layer of HTML does not leave out <i>:\n%s", got)
	}
}
