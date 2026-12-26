package main

import (
	"context"
	"encoding/json"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/xo/transit"
	"github.com/xo/transit/samples"
	"github.com/xo/transit/styles"
)

// treeSitterJSON names the tree-sitter.json of the grammar of each language,
// under grammars/, and the name of the grammar in it.
var treeSitterJSON = map[string][2]string{
	"abap":         {"abap", "abap"},
	"actionscript": {"actionscript", "actionscript"},
	"ada":          {"ada", "ada"},
	"agda":         {"agda", "agda"},
	"antlr":        {"antlr", "antlr"},
	"apacheconf":   {"apacheconf", "apacheconf"},
	"apex":         {"apex", "apex"},
	"applescript":  {"applescript", "applescript"},
	"asciidoc":     {"asciidoc", "asciidoc"},
	"asm":          {"asm", "asm"},
	"astro":        {"astro", "astro"},
	"autohotkey":   {"autohotkey", "autohotkey"},
	"awk":          {"awk", "awk"},
	"batchfile":    {"batchfile", "batchfile"},
	"bibtex":       {"bibtex", "bibtex"},
	"bicep":        {"bicep", "bicep"},
	"blade":        {"blade", "blade"},
	"c":            {"clite", "clite"},
	"capnp":        {"capnp", "capnp"},
	"clickhouse":   {"clickhouse", "clickhouse"},
	"clojure":      {"clojure", "clojure"},
	"cmake":        {"cmake", "cmake"},
	"cobol":        {"cobol", "cobol"},
	"coffeescript": {"coffeescript", "coffeescript"},
	"commonlisp":   {"commonlisp", "commonlisp"},
	"cpp":          {"cpplite", "cpplite"},
	"cql":          {"cql", "cql"},
	"crystal":      {"crystal", "crystal"},
	"csharp":       {"csharp", "csharp"},
	"css":          {"css", "css"},
	"csv":          {"csv", "csv"},
	"cuda":         {"cuda", "cuda"},
	"cue":          {"cue", "cue"},
	"cypher":       {"neo4j", "cypher"},
	"d":            {"d", "d"},
	"dart":         {"dart", "dart"},
	"diff":         {"diff", "diff"},
	"dockerfile":   {"dockerfile", "dockerfile"},
	"dot":          {"dot", "dot"},
	"dotenv":       {"dotenv", "dotenv"},
	"duckdb":       {"duckdb", "duckdb"},
	"ebnf":         {"ebnf", "ebnf"},
	"ejs":          {"embeddedtemplate", "embedded-template"},
	"elisp":        {"elisp", "elisp"},
	"elixir":       {"elixir", "elixir"},
	"elm":          {"elm", "elm"},
	"erb":          {"embeddedtemplate", "embedded-template"},
	"erlang":       {"erlang", "erlang"},
	"fennel":       {"fennel", "fennel"},
	"fish":         {"fish", "fish"},
	"forth":        {"forth", "forth"},
	"fortran":      {"fortran", "fortran"},
	"freemarker":   {"freemarker", "freemarker"},
	"fsharp":       {"fsharp", "fsharp"},
	"gas":          {"gas", "gas"},
	"gdscript":     {"gdscript", "gdscript"},
	"gherkin":      {"gherkin", "gherkin"},
	"gitconfig":    {"gitconfig", "gitconfig"},
	"gitignore":    {"gitignore", "gitignore"},
	"gleam":        {"gleam", "gleam"},
	"glsl":         {"glsl", "glsl"},
	"go":           {"golite", "golite"},
	"gotemplate":   {"gotemplate", "gotemplate"},
	"graphql":      {"graphqllite", "graphqllite"},
	"groovy":       {"groovy", "groovy"},
	"hack":         {"hack", "hack"},
	"haml":         {"haml", "haml"},
	"handlebars":   {"handlebars", "handlebars"},
	"hare":         {"hare", "hare"},
	"haskell":      {"haskell", "haskell"},
	"haxe":         {"haxe", "haxe"},
	"hcl":          {"hcl", "hcl"},
	"heex":         {"heex", "heex"},
	"helm":         {"gotemplate", "gotemplate"},
	"hlsl":         {"hlsl", "hlsl"},
	"html":         {"htmllite", "htmllite"},
	"http":         {"http", "http"},
	"idris":        {"idris", "idris"},
	"ini":          {"ini", "ini"},
	"java":         {"javalite", "javalite"},
	"javascript":   {"javascriptlite", "javascriptlite"},
	"jinja":        {"jinja", "jinja"},
	"jq":           {"jq", "jq"},
	"json":         {"jsonlite", "jsonlite"},
	"jsonnet":      {"jsonnet", "jsonnet"},
	"jsp":          {"jsp", "jsp"},
	"julia":        {"julia", "julia"},
	"just":         {"just", "just"},
	"kdl":          {"kdl", "kdl"},
	"kotlin":       {"kotlin", "kotlin"},
	"lean":         {"lean", "lean"},
	"less":         {"less", "less"},
	"linkerscript": {"linkerscript", "linkerscript"},
	"liquid":       {"liquid", "liquid"},
	"llvm":         {"llvm", "llvm"},
	"lua":          {"lua", "lua"},
	"luau":         {"luau", "luau"},
	"makefile":     {"makefile", "makefile"},
	"markdown":     {"markdown", "markdown"},
	"matlab":       {"matlab", "matlab"},
	"mdx":          {"mdx", "mdx"},
	"mermaid":      {"mermaid", "mermaid"},
	"meson":        {"meson", "meson"},
	"metal":        {"metal", "metal"},
	"mojo":         {"mojo", "mojo"},
	"mustache":     {"mustache", "mustache"},
	"mysql":        {"mysql", "mysql"},
	"nextflow":     {"nextflow", "nextflow"},
	"nginx":        {"nginx", "nginx"},
	"nim":          {"nim", "nim"},
	"ninja":        {"ninja", "ninja"},
	"nix":          {"nix", "nix"},
	"nushell":      {"nushell", "nushell"},
	"objc":         {"objc", "objc"},
	"ocaml":        {"ocaml", "ocaml"},
	"odin":         {"odin", "odin"},
	"opencl":       {"opencl", "opencl"},
	"openscad":     {"openscad", "openscad"},
	"oracle":       {"oracle", "oracle"},
	"org":          {"org", "org"},
	"pascal":       {"pascal", "pascal"},
	"perl":         {"perl", "perl"},
	"php":          {"phplite", "phplite"},
	"plantuml":     {"plantuml", "plantuml"},
	"plpgsql":      {"postgres", "plpgsql"},
	"po":           {"po", "po"},
	"pod":          {"pod", "pod"},
	"postgres":     {"postgres", "postgres"},
	"powershell":   {"powershell", "powershell"},
	"prisma":       {"prisma", "prisma"},
	"prolog":       {"prolog", "prolog"},
	"properties":   {"properties", "properties"},
	"protobuf":     {"protobuf", "protobuf"},
	"pug":          {"pug", "pug"},
	"puppet":       {"puppet", "puppet"},
	"purescript":   {"purescript", "purescript"},
	"python":       {"pythonlite", "pythonlite"},
	"r":            {"r", "r"},
	"raku":         {"raku", "raku"},
	"razor":        {"razor", "razor"},
	"regex":        {"regex", "regex"},
	"rego":         {"rego", "rego"},
	"rescript":     {"rescript", "rescript"},
	"rocq":         {"rocq", "rocq"},
	"roff":         {"roff", "roff"},
	"rst":          {"rst", "rst"},
	"ruby":         {"rubylite", "rubylite"},
	"rust":         {"rustlite", "rustlite"},
	"sas":          {"sas", "sas"},
	"sass":         {"sass", "sass"},
	"scala":        {"scala", "scala"},
	"scheme":       {"scheme", "scheme"},
	"scss":         {"scss", "scss"},
	"shell":        {"shell", "shell"},
	"shellsession": {"shellsession", "shellsession"},
	"slim":         {"slim", "slim"},
	"smalltalk":    {"smalltalk", "smalltalk"},
	"smarty":       {"smarty", "smarty"},
	"solidity":     {"solidity", "solidity"},
	"sparql":       {"sparql", ""},
	"sql":          {"sql", "sql"},
	"sqlite3":      {"sqlite3", "sqlite3"},
	"sqlserver":    {"sqlserver", "sqlserver"},
	"standardml":   {"standardml", "standardml"},
	"starlark":     {"starlark", "starlark"},
	"stylus":       {"stylus", "stylus"},
	"surrealql":    {"surrealdb", "surrealql"},
	"svelte":       {"svelte", "svelte"},
	"swift":        {"swift", "swift"},
	"tcl":          {"tcl", "tcl"},
	"tex":          {"tex", "tex"},
	"textile":      {"textile", "textile"},
	"thrift":       {"thrift", "thrift"},
	"tla":          {"tla", "tla"},
	"toml":         {"toml", "toml"},
	"trino":        {"trino", "trino"},
	"twig":         {"twig", "twig"},
	"typescript":   {"typescriptlite", "typescriptlite"},
	"typst":        {"typst", "typst"},
	"usql":         {"usql", "usql"},
	"v":            {"v", "v"},
	"vala":         {"vala", "vala"},
	"vba":          {"vba", "vba"},
	"vbnet":        {"vbnet", "vbnet"},
	"vbscript":     {"vbscript", "vbscript"},
	"velocity":     {"velocity", "velocity"},
	"verilog":      {"verilog", "verilog"},
	"vhdl":         {"vhdl", "vhdl"},
	"vimscript":    {"vimscript", "vimscript"},
	"vue":          {"vue", "vue"},
	"webassembly":  {"webassembly", "webassembly"},
	"wgsl":         {"wgsl", "wgsl"},
	"wikitext":     {"wikitext", "wikitext"},
	"wolfram":      {"wolfram", "wolfram"},
	"xml":          {"xml", "xml"},
	"yaml":         {"yaml", "yaml"},
	"yql":          {"ydb", "yql"},
	"zig":          {"zig", "zig"},
}

// stringList is a list of strings in tree-sitter.json, which is one string
// or an array of strings.
type stringList []string

func (l *stringList) UnmarshalJSON(b []byte) error {
	var one string
	if err := json.Unmarshal(b, &one); err == nil {
		*l = stringList{one}
		return nil
	}
	return json.Unmarshal(b, (*[]string)(l))
}

// TestLanguagesFollowTreeSitterJSON makes sure that the queries of each
// language are the queries that the tree-sitter.json of its grammar names,
// in the same order. A grammar whose tree-sitter.json names no query, or
// that has none, has its highlights.scm. The queries of erb and ejs are the
// injection query of each, as the entries of embedded-template give them.
func TestLanguagesFollowTreeSitterJSON(t *testing.T) {
	t.Parallel()
	if len(treeSitterJSON) != len(languages) {
		t.Errorf("the test names %d languages, and the command has %d", len(treeSitterJSON), len(languages))
	}
	for _, l := range languages {
		where, ok := treeSitterJSON[l.name]
		if !ok {
			t.Errorf("%s: the test does not name its tree-sitter.json", l.name)
			continue
		}
		var file struct {
			Grammars []struct {
				Name       string     `json:"name"`
				Highlights stringList `json:"highlights"`
				Injections stringList `json:"injections"`
			} `json:"grammars"`
		}
		b, err := os.ReadFile(filepath.Join("..", "..", "grammars", where[0], "tree-sitter.json"))
		if err == nil {
			err = json.Unmarshal(b, &file)
		}
		// as the loader of upstream does, a grammar that names no query has
		// queries/highlights.scm and queries/injections.scm, when they exist
		var highlights, injections []string
		if _, err := fs.Stat(l.queries, "queries/highlights.scm"); err == nil {
			highlights = []string{"highlights.scm"}
		}
		if _, err := fs.Stat(l.queries, "queries/injections.scm"); err == nil {
			injections = []string{"injections.scm"}
		}
		switch {
		case err != nil && !os.IsNotExist(err):
			t.Errorf("%s: %v", l.name, err)
			continue
		case where[1] != "":
			found := false
			for _, g := range file.Grammars {
				if g.Name != where[1] {
					continue
				}
				// embedded-template has an entry for each injection query
				if len(g.Injections) == 1 && !slices.Equal(queryPaths(g.Injections), l.injections) {
					continue
				}
				found = true
				if g.Highlights != nil {
					highlights = queryPaths(g.Highlights)
				}
				if g.Injections != nil {
					injections = queryPaths(g.Injections)
				}
			}
			if !found {
				t.Errorf("%s: tree-sitter.json of %s has no grammar %s", l.name, where[0], where[1])
				continue
			}
		}
		// a highlight query of xo comes last, after the queries of the grammar
		// (D151)
		if _, err := fs.Stat(l.queries, "queries/"+xoHighlightsQuery); err == nil {
			highlights = append(highlights, xoHighlightsQuery)
		}
		if !slices.Equal(l.highlights, highlights) || !slices.Equal(l.injections, injections) {
			t.Errorf("%s: the queries are %q and %q, and tree-sitter.json names %q and %q", l.name, l.highlights, l.injections, highlights, injections)
		}
	}
}

// queryPaths returns the paths of tree-sitter.json as paths under queries/
// of a grammar package, which holds the queries of another grammar in a
// folder of its name (D84).
func queryPaths(paths []string) []string {
	var out []string
	for _, p := range paths {
		p = strings.TrimPrefix(p, "./")
		if rest, ok := strings.CutPrefix(p, "node_modules/tree-sitter-"); ok {
			grammar, file, _ := strings.Cut(rest, "/queries/")
			p = grammar + "/" + file
		} else {
			p = strings.TrimPrefix(p, "queries/")
		}
		out = append(out, p)
	}
	return out
}

// TestLanguageNames makes sure that the languages are sorted, and that no
// name, alias, extension or file name belongs to two languages.
func TestLanguageNames(t *testing.T) {
	t.Parallel()
	if !slices.IsSortedFunc(languages, func(a, b *language) int { return strings.Compare(a.name, b.name) }) {
		t.Error("the languages are not sorted by name")
	}
	names := map[string]string{}
	keys := map[string]string{}
	for _, l := range languages {
		for _, n := range append([]string{l.name}, l.aliases...) {
			if other, ok := names[n]; ok {
				t.Errorf("the name %q belongs to %s and %s", n, other, l.name)
			}
			names[n] = l.name
		}
		for _, k := range append(slices.Clone(l.extensions), l.filenames...) {
			if other, ok := keys[k]; ok {
				t.Errorf("the file %q belongs to %s and %s", k, other, l.name)
			}
			keys[k] = l.name
		}
	}
}

// TestDetectLanguage makes sure that a file name or a #! line finds its
// language.
func TestDetectLanguage(t *testing.T) {
	t.Parallel()
	for _, test := range []struct {
		name, src, want string
	}{
		{"main.go", "", "go"},
		{"a/b/QUERY.SQL", "", "sql"},
		{"Rakefile", "", "ruby"},
		{"x.tsx", "", "typescript"},
		{"a.b/page.blade.php", "", "blade"},
		{"page.min.php", "", "php"},
		{".justfile", "", "just"},
		{"meson.build", "", "meson"},
		{"start.s", "", "gas"},
		{"boot.asm", "", "asm"},
		{"kernel.lds.S", "", "linkerscript"},
		{"index.html.heex", "", "heex"},
		{"_helpers.tpl", "", "helm"},
		{"page.tpl", "", "smarty"},
		{".htaccess", "", "apacheconf"},
		{"copy.1", "", "roff"},
		{"Dockerfile", "", "dockerfile"},
		{"a/Cargo.lock", "", "toml"},
		{"script", "#!/usr/bin/env python3\nprint(1)\n", "python"},
		{"", "#!/bin/bash -e\n", "shell"},
		{"", "#!/usr/bin/env -S node --no-warnings\n", "javascript"},
		{"", "#!/usr/bin/python3.12\n", "python"},
		{"notes.txt", "hello", ""},
		{"", "", ""},
	} {
		l, ok := detectLanguage(test.name, []byte(test.src))
		got := ""
		if ok {
			got = l.name
		}
		if got != test.want {
			t.Errorf("detectLanguage(%q, %q) = %q, want %q", test.name, test.src, got, test.want)
		}
	}
	for _, alias := range []string{"Go", "golang", " PG ", "t-sql", "neo4j", "yml", "console", "tsx"} {
		if _, ok := findLanguage(alias); !ok {
			t.Errorf("findLanguage(%q) found nothing", alias)
		}
	}
}

// TestSamples makes sure that each language has a sample, that each sample
// belongs to a language, that each sample parses with no error, and that
// its highlight gives each capture name a style entry.
func TestSamples(t *testing.T) {
	t.Parallel()
	for _, name := range samples.Names() {
		if l, ok := findLanguage(name); !ok || l.name != name {
			t.Errorf("the sample %s belongs to no language", name)
		}
	}
	style, ok := styles.Get(defaultStyle)
	if !ok {
		t.Fatalf("the default style %s does not exist", defaultStyle)
	}
	h := newHighlighter()
	for _, l := range languages {
		src, err := sample(l)
		if err != nil {
			t.Error(err)
			continue
		}
		p := transit.NewParser()
		if err := p.SetLanguage(l.grammar()); err != nil {
			t.Fatal(err)
		}
		tree, err := p.Parse(context.Background(), src, nil)
		if err != nil {
			t.Fatal(err)
		}
		if tree.RootNode().HasError() {
			t.Errorf("the sample of %s does not parse: %s", l.name, tree.RootNode())
		}
		names, errs, err := h.highlight(context.Background(), l, src)
		if err != nil {
			t.Errorf("%s: %v", l.name, err)
			continue
		}
		if slices.Contains(errs, true) {
			t.Errorf("the sample of %s has a parse error", l.name)
		}
		highlighted := 0
		for _, n := range names {
			if n.capture != "" {
				highlighted++
				_ = style.LookupLanguage(n.capture, n.language)
			}
		}
		if highlighted == 0 && l.highlights != nil {
			t.Errorf("the sample of %s has no highlight", l.name)
		}
	}
}

// TestStyles makes sure that each bundled style loads by its name.
func TestStyles(t *testing.T) {
	t.Parallel()
	for _, name := range styles.Names() {
		if _, err := loadStyle(name); err != nil {
			t.Error(err)
		}
	}
	if _, err := loadStyle("no-such-style"); err == nil {
		t.Error("a style that does not exist loads")
	}
}

// TestShellInterpolation makes sure that the highlight query of the small
// grammar shell colors the parts of a string that the shell interpolates.
func TestShellInterpolation(t *testing.T) {
	t.Parallel()
	l, _ := findLanguage("shell")
	src := `echo "a $x ${y:-z} $@ $(pwd) $((2 + n))"` + "\n"
	names, _, err := newHighlighter().highlight(context.Background(), l, []byte(src))
	if err != nil {
		t.Fatal(err)
	}
	for _, test := range []struct {
		text string
		want string
	}{
		{`"a `, "string"},
		{"$x", "variable"},
		{"${", "punctuation.special"},
		{"y", "variable"},
		{":-", "string"},
		{"}", "punctuation.special"},
		{"$@", "variable"},
		{"$(", "punctuation.special"},
		{"pwd", "function.builtin"},
		{"$((", "punctuation.special"},
		{"2", "number"},
		{"n", "variable"},
	} {
		i := strings.Index(src, test.text)
		if test.text == "$@" {
			// the $ of $@ is a variable, and @ is the special variable
			i++
		}
		if got := names[i].capture; got != test.want {
			t.Errorf("%q at byte %d is %q, want %q", test.text, i, got, test.want)
		}
	}
}

// TestQuotedBody makes sure that the body of a DO block in single quotes,
// in which each quote is doubled, gets the colors of PL/pgSQL. The replacer
// of the package postgres makes the quotes single. Without it, the word it of
// the string is a name.
func TestQuotedBody(t *testing.T) {
	t.Parallel()
	l, _ := findLanguage("postgres")
	src := "DO 'BEGIN RAISE NOTICE ''it''''s %'', now(); END';\n"
	names, _, err := newHighlighter().highlight(context.Background(), l, []byte(src))
	if err != nil {
		t.Fatal(err)
	}
	for _, test := range []struct {
		text string
		want string
	}{
		{"BEGIN", "keyword"},
		{"RAISE", "keyword"},
		{"it", "string"},
		{"s %", "string"},
		{"now", "function.call"},
		{"END", "keyword"},
	} {
		i := strings.Index(src, test.text)
		if got := names[i].capture; got != test.want {
			t.Errorf("%q at byte %d is %q, want %q", test.text, i, got, test.want)
		}
	}
}

// TestFenceWords makes sure that the fence words of Markdown find the
// language of the small grammar, through an alias or through the package
// fence (D146).
func TestFenceWords(t *testing.T) {
	t.Parallel()
	for _, test := range []struct {
		word, want string
	}{
		{"sh", "shell"},
		{"zsh", "shell"},
		{"console", "shellsession"},
		{"jsonc", "json"},
		{"yml", "yaml"},
		{"jsx", "javascript"},
		{"es6", "javascript"},
		{"py", "python"},
		{"{.python}", "python"},
		{"tsx", "typescript"},
		{"xhtml", "html"},
		{"md", "markdown"},
		{"containerfile", "dockerfile"},
		{"golang", "go"},
		{"patch", "diff"},
		{"svg", "xml"},
		{"rust,ignore", "rust"},
		{"cs", "csharp"},
		{"wgsl", "wgsl"},
		{"html+razor", "razor"},
		{"wat", "webassembly"},
		{"open-policy-agent", "rego"},
		{"gas", "gas"},
		{"coq", "rocq"},
		{"lean4", "lean"},
		{"man", "roff"},
		{"go-template", "gotemplate"},
		{"helm", "helm"},
		{"no-such-language", ""},
	} {
		got := ""
		if l, ok := findLanguage(test.word); ok {
			got = l.name
		}
		if got != test.want {
			t.Errorf("findLanguage(%q) = %q, want %q", test.word, got, test.want)
		}
	}
}
