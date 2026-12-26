package main

import (
	"bytes"
	"cmp"
	"io/fs"
	"path"
	"path/filepath"
	"reflect"
	"runtime"
	"slices"
	"strings"

	"github.com/xo/transit"
	"github.com/xo/transit/fence"
	"github.com/xo/transit/grammars/abap"
	"github.com/xo/transit/grammars/actionscript"
	"github.com/xo/transit/grammars/ada"
	"github.com/xo/transit/grammars/agda"
	"github.com/xo/transit/grammars/antlr"
	"github.com/xo/transit/grammars/apacheconf"
	"github.com/xo/transit/grammars/apex"
	"github.com/xo/transit/grammars/applescript"
	"github.com/xo/transit/grammars/asciidoc"
	"github.com/xo/transit/grammars/asm"
	"github.com/xo/transit/grammars/astro"
	"github.com/xo/transit/grammars/autohotkey"
	"github.com/xo/transit/grammars/awk"
	"github.com/xo/transit/grammars/batchfile"
	"github.com/xo/transit/grammars/bibtex"
	"github.com/xo/transit/grammars/bicep"
	"github.com/xo/transit/grammars/blade"
	"github.com/xo/transit/grammars/capnp"
	"github.com/xo/transit/grammars/clickhouse"
	"github.com/xo/transit/grammars/clite"
	"github.com/xo/transit/grammars/clojure"
	"github.com/xo/transit/grammars/cmake"
	"github.com/xo/transit/grammars/cobol"
	"github.com/xo/transit/grammars/coffeescript"
	"github.com/xo/transit/grammars/commonlisp"
	"github.com/xo/transit/grammars/cpplite"
	"github.com/xo/transit/grammars/cql"
	"github.com/xo/transit/grammars/crystal"
	"github.com/xo/transit/grammars/csharp"
	"github.com/xo/transit/grammars/css"
	"github.com/xo/transit/grammars/csv"
	"github.com/xo/transit/grammars/cuda"
	"github.com/xo/transit/grammars/cue"
	"github.com/xo/transit/grammars/d"
	"github.com/xo/transit/grammars/dart"
	"github.com/xo/transit/grammars/diff"
	"github.com/xo/transit/grammars/dockerfile"
	"github.com/xo/transit/grammars/dot"
	"github.com/xo/transit/grammars/dotenv"
	"github.com/xo/transit/grammars/duckdb"
	"github.com/xo/transit/grammars/ebnf"
	"github.com/xo/transit/grammars/elisp"
	"github.com/xo/transit/grammars/elixir"
	"github.com/xo/transit/grammars/elm"
	"github.com/xo/transit/grammars/embeddedtemplate"
	"github.com/xo/transit/grammars/erlang"
	"github.com/xo/transit/grammars/fennel"
	"github.com/xo/transit/grammars/fish"
	"github.com/xo/transit/grammars/forth"
	"github.com/xo/transit/grammars/fortran"
	"github.com/xo/transit/grammars/freemarker"
	"github.com/xo/transit/grammars/fsharp"
	"github.com/xo/transit/grammars/gas"
	"github.com/xo/transit/grammars/gdscript"
	"github.com/xo/transit/grammars/gherkin"
	"github.com/xo/transit/grammars/gitconfig"
	"github.com/xo/transit/grammars/gitignore"
	"github.com/xo/transit/grammars/gleam"
	"github.com/xo/transit/grammars/glsl"
	"github.com/xo/transit/grammars/golite"
	"github.com/xo/transit/grammars/gotemplate"
	"github.com/xo/transit/grammars/graphqllite"
	"github.com/xo/transit/grammars/groovy"
	"github.com/xo/transit/grammars/hack"
	"github.com/xo/transit/grammars/haml"
	"github.com/xo/transit/grammars/handlebars"
	"github.com/xo/transit/grammars/hare"
	"github.com/xo/transit/grammars/haskell"
	"github.com/xo/transit/grammars/haxe"
	"github.com/xo/transit/grammars/hcl"
	"github.com/xo/transit/grammars/heex"
	"github.com/xo/transit/grammars/hlsl"
	"github.com/xo/transit/grammars/htmllite"
	"github.com/xo/transit/grammars/http"
	"github.com/xo/transit/grammars/idris"
	"github.com/xo/transit/grammars/ini"
	"github.com/xo/transit/grammars/javalite"
	"github.com/xo/transit/grammars/javascriptlite"
	"github.com/xo/transit/grammars/jinja"
	"github.com/xo/transit/grammars/jq"
	"github.com/xo/transit/grammars/jsonlite"
	"github.com/xo/transit/grammars/jsonnet"
	"github.com/xo/transit/grammars/jsp"
	"github.com/xo/transit/grammars/julia"
	"github.com/xo/transit/grammars/just"
	"github.com/xo/transit/grammars/kdl"
	"github.com/xo/transit/grammars/kotlin"
	"github.com/xo/transit/grammars/lean"
	"github.com/xo/transit/grammars/less"
	"github.com/xo/transit/grammars/linkerscript"
	"github.com/xo/transit/grammars/liquid"
	"github.com/xo/transit/grammars/llvm"
	"github.com/xo/transit/grammars/lua"
	"github.com/xo/transit/grammars/luau"
	"github.com/xo/transit/grammars/makefile"
	"github.com/xo/transit/grammars/markdown"
	"github.com/xo/transit/grammars/matlab"
	"github.com/xo/transit/grammars/mdx"
	"github.com/xo/transit/grammars/mermaid"
	"github.com/xo/transit/grammars/meson"
	"github.com/xo/transit/grammars/metal"
	"github.com/xo/transit/grammars/mojo"
	"github.com/xo/transit/grammars/mustache"
	"github.com/xo/transit/grammars/mysql"
	"github.com/xo/transit/grammars/neo4j"
	"github.com/xo/transit/grammars/nextflow"
	"github.com/xo/transit/grammars/nginx"
	"github.com/xo/transit/grammars/nim"
	"github.com/xo/transit/grammars/ninja"
	"github.com/xo/transit/grammars/nix"
	"github.com/xo/transit/grammars/nushell"
	"github.com/xo/transit/grammars/objc"
	"github.com/xo/transit/grammars/ocaml"
	"github.com/xo/transit/grammars/odin"
	"github.com/xo/transit/grammars/opencl"
	"github.com/xo/transit/grammars/openscad"
	"github.com/xo/transit/grammars/oracle"
	"github.com/xo/transit/grammars/org"
	"github.com/xo/transit/grammars/pascal"
	"github.com/xo/transit/grammars/perl"
	"github.com/xo/transit/grammars/phplite"
	"github.com/xo/transit/grammars/plantuml"
	"github.com/xo/transit/grammars/po"
	"github.com/xo/transit/grammars/pod"
	"github.com/xo/transit/grammars/postgres/plpgsql"
	"github.com/xo/transit/grammars/postgres/postgres"
	"github.com/xo/transit/grammars/powershell"
	"github.com/xo/transit/grammars/prisma"
	"github.com/xo/transit/grammars/prolog"
	"github.com/xo/transit/grammars/properties"
	"github.com/xo/transit/grammars/protobuf"
	"github.com/xo/transit/grammars/pug"
	"github.com/xo/transit/grammars/puppet"
	"github.com/xo/transit/grammars/purescript"
	"github.com/xo/transit/grammars/pythonlite"
	"github.com/xo/transit/grammars/r"
	"github.com/xo/transit/grammars/raku"
	"github.com/xo/transit/grammars/razor"
	"github.com/xo/transit/grammars/regex"
	"github.com/xo/transit/grammars/rego"
	"github.com/xo/transit/grammars/rescript"
	"github.com/xo/transit/grammars/rocq"
	"github.com/xo/transit/grammars/roff"
	"github.com/xo/transit/grammars/rst"
	"github.com/xo/transit/grammars/rubylite"
	"github.com/xo/transit/grammars/rustlite"
	"github.com/xo/transit/grammars/sas"
	"github.com/xo/transit/grammars/sass"
	"github.com/xo/transit/grammars/scala"
	"github.com/xo/transit/grammars/scheme"
	"github.com/xo/transit/grammars/scss"
	"github.com/xo/transit/grammars/shell"
	"github.com/xo/transit/grammars/shellsession"
	"github.com/xo/transit/grammars/slim"
	"github.com/xo/transit/grammars/smalltalk"
	"github.com/xo/transit/grammars/smarty"
	"github.com/xo/transit/grammars/solidity"
	"github.com/xo/transit/grammars/sparql"
	"github.com/xo/transit/grammars/sql"
	"github.com/xo/transit/grammars/sqlite3"
	"github.com/xo/transit/grammars/sqlserver"
	"github.com/xo/transit/grammars/standardml"
	"github.com/xo/transit/grammars/starlark"
	"github.com/xo/transit/grammars/stylus"
	"github.com/xo/transit/grammars/surrealdb"
	"github.com/xo/transit/grammars/svelte"
	"github.com/xo/transit/grammars/swift"
	"github.com/xo/transit/grammars/tcl"
	"github.com/xo/transit/grammars/tex"
	"github.com/xo/transit/grammars/textile"
	"github.com/xo/transit/grammars/thrift"
	"github.com/xo/transit/grammars/tla"
	"github.com/xo/transit/grammars/toml"
	"github.com/xo/transit/grammars/trino"
	"github.com/xo/transit/grammars/twig"
	"github.com/xo/transit/grammars/typescriptlite"
	"github.com/xo/transit/grammars/typst"
	"github.com/xo/transit/grammars/usql"
	"github.com/xo/transit/grammars/v"
	"github.com/xo/transit/grammars/vala"
	"github.com/xo/transit/grammars/vba"
	"github.com/xo/transit/grammars/vbnet"
	"github.com/xo/transit/grammars/vbscript"
	"github.com/xo/transit/grammars/velocity"
	"github.com/xo/transit/grammars/verilog"
	"github.com/xo/transit/grammars/vhdl"
	"github.com/xo/transit/grammars/vimscript"
	"github.com/xo/transit/grammars/vue"
	"github.com/xo/transit/grammars/webassembly"
	"github.com/xo/transit/grammars/wgsl"
	"github.com/xo/transit/grammars/wikitext"
	"github.com/xo/transit/grammars/wolfram"
	"github.com/xo/transit/grammars/xml"
	"github.com/xo/transit/grammars/yaml"
	"github.com/xo/transit/grammars/ydb"
	"github.com/xo/transit/grammars/zig"
	"github.com/xo/transit/inject"
)

// The names of the highlight query and of the injection query of a grammar,
// under queries/.
const (
	highlightsQuery = "highlights.scm"
	injectionsQuery = "injections.scm"
	// xoHighlightsQuery is the highlight query that xo writes for a grammar
	// whose highlight query is copied from its repository. It comes after
	// the copied query, so its patterns win (D151).
	xoHighlightsQuery = "highlights-xo.scm"
)

// language is a language that the command highlights: a grammar package,
// the queries that highlight it, and the names that find it.
type language struct {
	// name is the name of the language on the command line, and the name of
	// its sample in samples/.
	name string
	// aliases are other names of the language, which --lang and an
	// injection query can give.
	aliases []string
	// extensions are the extensions of the files of the language, without
	// the first dot. An extension can have two parts, such as blade.php.
	extensions []string
	// filenames are whole names of files of the language, such as Rakefile.
	filenames []string
	// interpreters are the commands of a #! line of a script of the
	// language.
	interpreters []string
	// linguist are the names of the languages of Linguist that the language
	// reads. A fence word of Markdown that is not a name or an alias finds
	// the language through them and the package fence (D146).
	linguist []string
	// grammar returns the language of the grammar package.
	grammar func() *transit.Language
	// queries holds the queries of the grammar package.
	queries fs.FS
	// highlights and injections are the paths under queries/ of the
	// highlight queries and of the injection queries, in the order of the
	// tree-sitter.json of the grammar. A test makes sure of it.
	highlights, injections []string
	// replacer is the Replacer of the grammar package, which changes the
	// text of a node of the grammar in a layer that the node holds, or nil.
	replacer inject.Replacer
	// source is the repository of the grammar, or "" for a grammar that xo
	// writes in the repository of transit.
	source string
}

// xoSource is the source of a grammar that xo writes.
const xoSource = "https://github.com/xo/transit"

// repository returns the repository that the grammar comes from.
func (l *language) repository() string {
	return cmp.Or(l.source, xoSource)
}

// importPath returns the import path of the grammar package. It is the name
// of the function grammar, such as
// github.com/xo/transit/grammars/golite.Language, without the function.
func (l *language) importPath() string {
	name := runtime.FuncForPC(reflect.ValueOf(l.grammar).Pointer()).Name()
	return strings.TrimSuffix(name, ".Language")
}

// languages holds each language, sorted by name. Each grammar package that
// the command imports has one. The grammar embedded_template has two, erb and
// ejs, and the grammar gotemplate has two, gotemplate and helm (D175). Each of
// the two takes one of the injection queries that tree-sitter.json names.
// Where xo wrote a small grammar for a language that has a fixture grammar,
// the language takes the small grammar, which keeps the command small
// (D145, D157).
var languages = []*language{
	{
		name:       "abap",
		extensions: []string{"abap"},
		linguist:   []string{"ABAP"},
		grammar:    abap.Language,
		queries:    abap.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "actionscript",
		extensions: []string{"as"},
		linguist:   []string{"ActionScript"},
		grammar:    actionscript.Language,
		queries:    actionscript.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "ada",
		aliases:    []string{"ada95", "ada2005"},
		extensions: []string{"ada", "adb", "ads"},
		linguist:   []string{"Ada"},
		grammar:    ada.Language,
		queries:    ada.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "agda",
		extensions: []string{"agda"},
		linguist:   []string{"Agda"},
		grammar:    agda.Language,
		queries:    agda.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "antlr",
		aliases:    []string{"antlr4", "antlr3", "g3"},
		extensions: []string{"g4", "g3"},
		linguist:   []string{"ANTLR"},
		grammar:    antlr.Language,
		queries:    antlr.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "apacheconf",
		aliases:    []string{"htaccess", "httpd"},
		extensions: []string{"apacheconf", "htaccess"},
		filenames:  []string{".htaccess", "httpd.conf", "apache2.conf"},
		linguist:   []string{"ApacheConf"},
		grammar:    apacheconf.Language,
		queries:    apacheconf.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "apex",
		extensions: []string{"apex", "trigger"},
		linguist:   []string{"Apex"},
		grammar:    apex.Language,
		queries:    apex.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "applescript",
		extensions:   []string{"applescript"},
		interpreters: []string{"osascript"},
		linguist:     []string{"AppleScript"},
		grammar:      applescript.Language,
		queries:      applescript.Queries,
		highlights:   []string{highlightsQuery},
		injections:   []string{injectionsQuery},
	},
	{
		name:       "asciidoc",
		aliases:    []string{"adoc", "asciidoctor"},
		extensions: []string{"asciidoc", "adoc"},
		linguist:   []string{"AsciiDoc"},
		grammar:    asciidoc.Language,
		queries:    asciidoc.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "asm",
		aliases:    []string{"assembly", "nasm"},
		extensions: []string{"asm", "nasm"},
		linguist:   []string{"Assembly"},
		grammar:    asm.Language,
		queries:    asm.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "astro",
		extensions: []string{"astro"},
		linguist:   []string{"Astro"},
		grammar:    astro.Language,
		queries:    astro.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "autohotkey",
		aliases:    []string{"autohotkey2", "ahk2"},
		extensions: []string{"ahk", "ahkl", "ah2"},
		linguist:   []string{"AutoHotkey"},
		grammar:    autohotkey.Language,
		queries:    autohotkey.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "awk",
		aliases:      []string{"gawk", "mawk", "nawk"},
		extensions:   []string{"awk", "auk", "gawk", "mawk", "nawk"},
		interpreters: []string{"awk", "gawk", "mawk", "nawk"},
		linguist:     []string{"Awk"},
		grammar:      awk.Language,
		queries:      awk.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "batchfile",
		aliases:    []string{"bat", "batch", "cmd"},
		extensions: []string{"bat", "cmd"},
		linguist:   []string{"Batchfile"},
		grammar:    batchfile.Language,
		queries:    batchfile.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "bibtex",
		aliases:    []string{"bib", "biblatex"},
		extensions: []string{"bib", "bibtex"},
		linguist:   []string{"BibTeX"},
		grammar:    bibtex.Language,
		queries:    bibtex.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "bicep",
		aliases:    []string{"bicepparam"},
		extensions: []string{"bicep", "bicepparam"},
		linguist:   []string{"Bicep"},
		grammar:    bicep.Language,
		queries:    bicep.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "blade",
		extensions: []string{"blade", "blade.php"},
		linguist:   []string{"Blade"},
		grammar:    blade.Language,
		queries:    blade.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "c",
		aliases:    []string{"h", "clite"},
		extensions: []string{"c", "h"},
		linguist:   []string{"C"},
		grammar:    clite.Language,
		queries:    clite.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "capnp",
		aliases:    []string{"capnproto"},
		extensions: []string{"capnp"},
		linguist:   []string{"Cap'n Proto"},
		grammar:    capnp.Language,
		queries:    capnp.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "clickhouse",
		aliases:    []string{"ch"},
		extensions: []string{"clickhouse"},
		grammar:    clickhouse.Language,
		queries:    clickhouse.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "clojure",
		aliases:    []string{"clj", "cljs", "cljc", "edn"},
		extensions: []string{"clj", "cljs", "cljc", "edn"},
		linguist:   []string{"Clojure", "edn"},
		grammar:    clojure.Language,
		queries:    clojure.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "cmake",
		extensions: []string{"cmake"},
		filenames:  []string{"CMakeLists.txt"},
		linguist:   []string{"CMake"},
		grammar:    cmake.Language,
		queries:    cmake.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "cobol",
		extensions: []string{"cob", "cbl", "ccp", "cobol", "cpy"},
		linguist:   []string{"COBOL"},
		grammar:    cobol.Language,
		queries:    cobol.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:         "coffeescript",
		aliases:      []string{"coffee", "coffee-script", "iced"},
		extensions:   []string{"coffee", "cake", "cjsx", "iced"},
		filenames:    []string{"Cakefile"},
		interpreters: []string{"coffee"},
		linguist:     []string{"CoffeeScript"},
		grammar:      coffeescript.Language,
		queries:      coffeescript.Queries,
		highlights:   []string{highlightsQuery},
		injections:   []string{injectionsQuery},
	},
	{
		name:         "commonlisp",
		aliases:      []string{"lisp", "common-lisp", "cl"},
		extensions:   []string{"lisp", "asd", "cl", "l", "lsp", "ny", "podsl", "sexp"},
		interpreters: []string{"lisp", "sbcl", "ccl", "clisp", "ecl"},
		linguist:     []string{"Common Lisp"},
		grammar:      commonlisp.Language,
		queries:      commonlisp.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "cpp",
		aliases:    []string{"c++", "cc", "cxx", "hpp", "cpplite"},
		extensions: []string{"cc", "cpp", "cxx", "c++", "hpp", "hxx", "hh", "h++"},
		linguist:   []string{"C++"},
		grammar:    cpplite.Language,
		queries:    cpplite.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "cql",
		aliases:    []string{"cassandra", "scylla", "scylladb"},
		extensions: []string{"cql"},
		grammar:    cql.Language,
		queries:    cql.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "crystal",
		aliases:      []string{"cr"},
		extensions:   []string{"cr"},
		interpreters: []string{"crystal"},
		linguist:     []string{"Crystal"},
		grammar:      crystal.Language,
		queries:      crystal.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "csharp",
		aliases:    []string{"cs", "c#"},
		extensions: []string{"cs", "csx"},
		linguist:   []string{"C#"},
		grammar:    csharp.Language,
		queries:    csharp.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "css",
		extensions: []string{"css"},
		linguist:   []string{"CSS"},
		grammar:    css.Language,
		queries:    css.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "csv",
		aliases:    []string{"tsv"},
		extensions: []string{"csv", "tsv"},
		linguist:   []string{"CSV", "TSV"},
		grammar:    csv.Language,
		queries:    csv.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "cuda",
		aliases:    []string{"cu", "cuh"},
		extensions: []string{"cu", "cuh"},
		linguist:   []string{"Cuda"},
		grammar:    cuda.Language,
		queries:    cuda.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "cue",
		extensions: []string{"cue"},
		linguist:   []string{"CUE"},
		grammar:    cue.Language,
		queries:    cue.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "cypher",
		aliases:    []string{"neo4j"},
		extensions: []string{"cypher", "cyp"},
		linguist:   []string{"Cypher"},
		grammar:    neo4j.Language,
		queries:    neo4j.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "d",
		aliases:    []string{"dlang"},
		extensions: []string{"d", "di"},
		linguist:   []string{"D"},
		grammar:    d.Language,
		queries:    d.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "dart",
		extensions: []string{"dart"},
		linguist:   []string{"Dart"},
		grammar:    dart.Language,
		queries:    dart.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "diff",
		aliases:    []string{"patch", "udiff"},
		extensions: []string{"diff", "patch"},
		linguist:   []string{"Diff"},
		grammar:    diff.Language,
		queries:    diff.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "dockerfile",
		aliases:    []string{"containerfile", "docker"},
		extensions: []string{"dockerfile", "containerfile"},
		filenames:  []string{"Dockerfile", "Containerfile"},
		linguist:   []string{"Dockerfile"},
		grammar:    dockerfile.Language,
		queries:    dockerfile.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "dot",
		aliases:    []string{"graphviz", "gv"},
		extensions: []string{"dot", "gv"},
		linguist:   []string{"Graphviz (DOT)"},
		grammar:    dot.Language,
		queries:    dot.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "dotenv",
		aliases:    []string{"env"},
		extensions: []string{"env"},
		filenames:  []string{".env", ".env.example", ".env.local"},
		linguist:   []string{"Dotenv"},
		grammar:    dotenv.Language,
		queries:    dotenv.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "duckdb",
		extensions: []string{"duckdb"},
		grammar:    duckdb.Language,
		queries:    duckdb.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "ebnf",
		extensions: []string{"ebnf"},
		linguist:   []string{"EBNF"},
		grammar:    ebnf.Language,
		queries:    ebnf.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "ejs",
		extensions: []string{"ejs"},
		linguist:   []string{"EJS"},
		grammar:    embeddedtemplate.Language,
		queries:    embeddedtemplate.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{"injections-ejs.scm"},
		source:     "https://github.com/tree-sitter/tree-sitter-embedded-template",
	},
	{
		name:       "elisp",
		aliases:    []string{"cask", "eask", "emacs", "emacs-lisp", "el"},
		extensions: []string{"el", "eld", "emacs"},
		filenames:  []string{".abbrev_defs", ".emacs", ".emacs.desktop", ".gnus", ".spacemacs", ".viper", "Cask", "Eask", "Project.ede", "_emacs", "abbrev_defs"},
		linguist:   []string{"Emacs Lisp"},
		grammar:    elisp.Language,
		queries:    elisp.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "elixir",
		aliases:      []string{"ex", "exs", "iex"},
		extensions:   []string{"ex", "exs"},
		interpreters: []string{"elixir"},
		linguist:     []string{"Elixir"},
		grammar:      elixir.Language,
		queries:      elixir.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "elm",
		extensions: []string{"elm"},
		linguist:   []string{"Elm"},
		grammar:    elm.Language,
		queries:    elm.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "erb",
		aliases:    []string{"embedded_template", "embeddedtemplate"},
		extensions: []string{"erb"},
		linguist:   []string{"HTML+ERB"},
		grammar:    embeddedtemplate.Language,
		queries:    embeddedtemplate.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{"injections-erb.scm"},
		source:     "https://github.com/tree-sitter/tree-sitter-embedded-template",
	},
	{
		name:         "erlang",
		aliases:      []string{"erl"},
		extensions:   []string{"erl", "hrl"},
		interpreters: []string{"escript"},
		linguist:     []string{"Erlang"},
		grammar:      erlang.Language,
		queries:      erlang.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "fennel",
		extensions:   []string{"fnl"},
		interpreters: []string{"fennel"},
		linguist:     []string{"Fennel"},
		grammar:      fennel.Language,
		queries:      fennel.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "fish",
		extensions:   []string{"fish"},
		interpreters: []string{"fish"},
		linguist:     []string{"fish"},
		grammar:      fish.Language,
		queries:      fish.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "forth",
		aliases:      []string{"gforth"},
		extensions:   []string{"fth", "4th", "forth", "fr", "frt"},
		interpreters: []string{"gforth"},
		linguist:     []string{"Forth"},
		grammar:      forth.Language,
		queries:      forth.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "fortran",
		aliases:    []string{"f90", "fortran-free-form"},
		extensions: []string{"f", "f77", "for", "fpp", "f90", "f03", "f08", "f95"},
		linguist:   []string{"Fortran", "Fortran Free Form"},
		grammar:    fortran.Language,
		queries:    fortran.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "freemarker",
		extensions: []string{"ftl", "ftlh", "ftlx"},
		linguist:   []string{"FreeMarker"},
		grammar:    freemarker.Language,
		queries:    freemarker.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "fsharp",
		aliases:    []string{"f#", "fs", "fsx", "fsi"},
		extensions: []string{"fs", "fsi", "fsx"},
		linguist:   []string{"F#"},
		grammar:    fsharp.Language,
		queries:    fsharp.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "gas",
		aliases:    []string{"gnu-asm"},
		extensions: []string{"s"},
		linguist:   []string{"Unix Assembly"},
		grammar:    gas.Language,
		queries:    gas.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "gdscript",
		aliases:    []string{"gd"},
		extensions: []string{"gd"},
		linguist:   []string{"GDScript"},
		grammar:    gdscript.Language,
		queries:    gdscript.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "gherkin",
		aliases:    []string{"cucumber", "feature", "story"},
		extensions: []string{"feature", "story"},
		linguist:   []string{"Gherkin"},
		grammar:    gherkin.Language,
		queries:    gherkin.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "gitconfig",
		aliases:    []string{"git-config", "gitmodules"},
		filenames:  []string{".gitconfig", ".gitmodules"},
		linguist:   []string{"Git Config"},
		grammar:    gitconfig.Language,
		queries:    gitconfig.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "gitignore",
		aliases:    []string{"ignore", "dockerignore", "npmignore"},
		filenames:  []string{".gitignore", ".dockerignore", ".npmignore"},
		linguist:   []string{"Ignore List"},
		grammar:    gitignore.Language,
		queries:    gitignore.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "gleam",
		extensions: []string{"gleam"},
		linguist:   []string{"Gleam"},
		grammar:    gleam.Language,
		queries:    gleam.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "glsl",
		aliases:    []string{"vert", "frag", "geom", "tesc", "tese", "vsh", "fsh"},
		extensions: []string{"glsl", "fp", "frag", "frg", "fsh", "fshader", "geo", "geom", "glslf", "glslv", "gs", "gshader", "rchit", "rmiss", "shader", "tesc", "tese", "vert", "vrx", "vs", "vsh", "vshader"},
		linguist:   []string{"GLSL"},
		grammar:    glsl.Language,
		queries:    glsl.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "go",
		aliases:    []string{"golang", "golite"},
		extensions: []string{"go"},
		linguist:   []string{"Go"},
		grammar:    golite.Language,
		queries:    golite.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "gotemplate",
		aliases:    []string{"go-text-template", "go-html-template"},
		extensions: []string{"gotmpl", "tmpl", "gohtml"},
		linguist:   []string{"Go Template"},
		grammar:    gotemplate.Language,
		queries:    gotemplate.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "graphql",
		aliases:    []string{"gql", "graphqllite"},
		extensions: []string{"graphql", "graphqls", "gql"},
		linguist:   []string{"GraphQL"},
		grammar:    graphqllite.Language,
		queries:    graphqllite.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "groovy",
		aliases:      []string{"gradle", "gvy", "jenkinsfile"},
		extensions:   []string{"groovy", "gradle", "gvy"},
		filenames:    []string{"Jenkinsfile"},
		interpreters: []string{"groovy"},
		linguist:     []string{"Groovy", "Gradle"},
		grammar:      groovy.Language,
		queries:      groovy.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "hack",
		aliases:      []string{"hhvm", "hacklang"},
		extensions:   []string{"hack", "hhi"},
		interpreters: []string{"hhvm"},
		linguist:     []string{"Hack"},
		grammar:      hack.Language,
		queries:      hack.Queries,
		highlights:   []string{highlightsQuery},
		injections:   []string{injectionsQuery},
	},
	{
		name:       "haml",
		extensions: []string{"haml", "haml.deface"},
		linguist:   []string{"Haml"},
		grammar:    haml.Language,
		queries:    haml.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "handlebars",
		aliases:    []string{"hbs", "htmlbars"},
		extensions: []string{"handlebars", "hbs"},
		linguist:   []string{"Handlebars"},
		grammar:    handlebars.Language,
		queries:    handlebars.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "hare",
		extensions: []string{"ha"},
		linguist:   []string{"Hare"},
		grammar:    hare.Language,
		queries:    hare.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "haskell",
		aliases:      []string{"hs"},
		extensions:   []string{"hs"},
		interpreters: []string{"runghc", "runhaskell"},
		linguist:     []string{"Haskell"},
		grammar:      haskell.Language,
		queries:      haskell.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "haxe",
		aliases:    []string{"hx"},
		extensions: []string{"hx", "hxsl"},
		linguist:   []string{"Haxe"},
		grammar:    haxe.Language,
		queries:    haxe.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "hcl",
		aliases:    []string{"terraform", "tf", "tfvars", "nomad"},
		extensions: []string{"hcl", "tf", "tfvars", "nomad"},
		linguist:   []string{"HCL"},
		grammar:    hcl.Language,
		queries:    hcl.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "heex",
		extensions: []string{"heex", "eex", "leex"},
		linguist:   []string{"HTML+EEX"},
		grammar:    heex.Language,
		queries:    heex.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "helm",
		aliases:    []string{"helm-chart", "helm-template"},
		filenames:  []string{"_helpers.tpl"},
		grammar:    gotemplate.Language,
		queries:    gotemplate.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{"injections-yaml.scm"},
	},
	{
		name:       "hlsl",
		aliases:    []string{"hlsli"},
		extensions: []string{"hlsl", "cginc", "fx", "fxh", "hlsli"},
		linguist:   []string{"HLSL"},
		grammar:    hlsl.Language,
		queries:    hlsl.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "html",
		aliases:    []string{"htm", "xhtml", "htmllite"},
		extensions: []string{"html", "htm", "xhtml"},
		linguist:   []string{"HTML"},
		grammar:    htmllite.Language,
		queries:    htmllite.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "http",
		aliases:    []string{"https", "rest"},
		extensions: []string{"http", "rest"},
		linguist:   []string{"HTTP"},
		grammar:    http.Language,
		queries:    http.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "idris",
		aliases:    []string{"idris2"},
		extensions: []string{"idr"},
		linguist:   []string{"Idris"},
		grammar:    idris.Language,
		queries:    idris.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "ini",
		aliases:    []string{"cfg", "conf", "dosini"},
		extensions: []string{"ini", "cfg", "conf"},
		linguist:   []string{"INI"},
		grammar:    ini.Language,
		queries:    ini.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "java",
		aliases:    []string{"javalite"},
		extensions: []string{"java"},
		linguist:   []string{"Java"},
		grammar:    javalite.Language,
		queries:    javalite.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "javascript",
		aliases:      []string{"js", "jsx", "node", "mjs", "cjs", "javascriptlite"},
		extensions:   []string{"js", "mjs", "cjs", "jsx"},
		interpreters: []string{"node", "nodejs"},
		linguist:     []string{"JavaScript"},
		grammar:      javascriptlite.Language,
		queries:      javascriptlite.Queries,
		highlights:   []string{highlightsQuery},
		injections:   []string{injectionsQuery},
	},
	{
		name:       "jinja",
		aliases:    []string{"django", "html+django", "html+jinja", "htmldjango", "jinja2", "j2"},
		extensions: []string{"jinja", "j2", "jinja2"},
		linguist:   []string{"Jinja"},
		grammar:    jinja.Language,
		queries:    jinja.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:         "jq",
		extensions:   []string{"jq"},
		filenames:    []string{".jq"},
		interpreters: []string{"jq"},
		linguist:     []string{"jq"},
		grammar:      jq.Language,
		queries:      jq.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "json",
		aliases:    []string{"jsonc", "jsonl", "json5", "jsonlite"},
		extensions: []string{"json", "jsonc", "jsonl", "json5"},
		filenames:  []string{".prettierrc", ".babelrc", ".eslintrc"},
		linguist:   []string{"JSON", "JSON with Comments", "JSON5", "JSONLD"},
		grammar:    jsonlite.Language,
		queries:    jsonlite.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "jsonnet",
		aliases:    []string{"libsonnet"},
		extensions: []string{"jsonnet", "libsonnet"},
		linguist:   []string{"Jsonnet"},
		grammar:    jsonnet.Language,
		queries:    jsonnet.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "jsp",
		aliases:    []string{"jspf"},
		extensions: []string{"jsp", "jspf", "tag", "tagf"},
		linguist:   []string{"Java Server Pages"},
		grammar:    jsp.Language,
		queries:    jsp.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:         "julia",
		aliases:      []string{"jl"},
		extensions:   []string{"jl"},
		interpreters: []string{"julia"},
		linguist:     []string{"Julia"},
		grammar:      julia.Language,
		queries:      julia.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "just",
		aliases:      []string{"justfile"},
		extensions:   []string{"just"},
		filenames:    []string{".justfile", "JUSTFILE", "Justfile", "justfile"},
		interpreters: []string{"just"},
		linguist:     []string{"Just"},
		grammar:      just.Language,
		queries:      just.Queries,
		highlights:   []string{highlightsQuery},
		injections:   []string{injectionsQuery},
	},
	{
		name:       "kdl",
		extensions: []string{"kdl"},
		linguist:   []string{"KDL"},
		grammar:    kdl.Language,
		queries:    kdl.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "kotlin",
		aliases:    []string{"kt", "kts"},
		extensions: []string{"kt", "kts"},
		linguist:   []string{"Kotlin"},
		grammar:    kotlin.Language,
		queries:    kotlin.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "lean",
		aliases:    []string{"lean3"},
		extensions: []string{"lean"},
		linguist:   []string{"Lean", "Lean 4"},
		grammar:    lean.Language,
		queries:    lean.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "less",
		aliases:    []string{"less-css"},
		extensions: []string{"less"},
		linguist:   []string{"Less"},
		grammar:    less.Language,
		queries:    less.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "linkerscript",
		extensions: []string{"ld", "lds", "lds.s"},
		filenames:  []string{"ld.script"},
		linguist:   []string{"Linker Script"},
		grammar:    linkerscript.Language,
		queries:    linkerscript.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "liquid",
		extensions: []string{"liquid"},
		linguist:   []string{"Liquid"},
		grammar:    liquid.Language,
		queries:    liquid.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "llvm",
		aliases:    []string{"llvm-ir"},
		extensions: []string{"ll"},
		linguist:   []string{"LLVM"},
		grammar:    llvm.Language,
		queries:    llvm.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "lua",
		extensions:   []string{"lua"},
		interpreters: []string{"lua"},
		linguist:     []string{"Lua"},
		grammar:      lua.Language,
		queries:      lua.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "luau",
		extensions:   []string{"luau"},
		interpreters: []string{"luau", "lune", "lute"},
		linguist:     []string{"Luau"},
		grammar:      luau.Language,
		queries:      luau.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "makefile",
		aliases:    []string{"make", "mk", "mak"},
		extensions: []string{"mk", "mak"},
		filenames:  []string{"Makefile", "makefile", "GNUmakefile"},
		linguist:   []string{"Makefile"},
		grammar:    makefile.Language,
		queries:    makefile.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "markdown",
		aliases:    []string{"md"},
		extensions: []string{"md", "markdown"},
		linguist:   []string{"Markdown"},
		grammar:    markdown.Language,
		queries:    markdown.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "matlab",
		aliases:    []string{"octave"},
		extensions: []string{"matlab"},
		linguist:   []string{"MATLAB"},
		grammar:    matlab.Language,
		queries:    matlab.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "mdx",
		extensions: []string{"mdx"},
		linguist:   []string{"MDX"},
		grammar:    mdx.Language,
		queries:    mdx.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "mermaid",
		aliases:    []string{"mmd"},
		extensions: []string{"mmd", "mermaid"},
		linguist:   []string{"Mermaid"},
		grammar:    mermaid.Language,
		queries:    mermaid.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "meson",
		filenames:  []string{"meson.build", "meson.options", "meson_options.txt"},
		linguist:   []string{"Meson"},
		grammar:    meson.Language,
		queries:    meson.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "metal",
		aliases:    []string{"msl"},
		extensions: []string{"metal"},
		linguist:   []string{"Metal"},
		grammar:    metal.Language,
		queries:    metal.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "mojo",
		extensions:   []string{"mojo", "🔥"},
		interpreters: []string{"mojo"},
		linguist:     []string{"Mojo"},
		grammar:      mojo.Language,
		queries:      mojo.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "mustache",
		extensions: []string{"mustache"},
		linguist:   []string{"Mustache"},
		grammar:    mustache.Language,
		queries:    mustache.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "mysql",
		aliases:    []string{"mariadb"},
		extensions: []string{"mysql"},
		grammar:    mysql.Language,
		queries:    mysql.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:         "nextflow",
		aliases:      []string{"nf"},
		extensions:   []string{"nf"},
		filenames:    []string{"nextflow.config"},
		interpreters: []string{"nextflow"},
		linguist:     []string{"Nextflow"},
		grammar:      nextflow.Language,
		queries:      nextflow.Queries,
		highlights:   []string{highlightsQuery},
		injections:   []string{injectionsQuery},
	},
	{
		name:       "nginx",
		aliases:    []string{"nginxconf"},
		filenames:  []string{"nginx.conf"},
		linguist:   []string{"Nginx"},
		grammar:    nginx.Language,
		queries:    nginx.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "nim",
		aliases:    []string{"nims", "nimble"},
		extensions: []string{"nim", "nimble", "nimrod", "nims"},
		filenames:  []string{"nim.cfg"},
		linguist:   []string{"Nim"},
		grammar:    nim.Language,
		queries:    nim.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "ninja",
		extensions: []string{"ninja"},
		linguist:   []string{"Ninja"},
		grammar:    ninja.Language,
		queries:    ninja.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "nix",
		aliases:    []string{"nixos"},
		extensions: []string{"nix"},
		linguist:   []string{"Nix"},
		grammar:    nix.Language,
		queries:    nix.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "nushell",
		aliases:      []string{"nu-script", "nushell-script", "nu"},
		extensions:   []string{"nu"},
		interpreters: []string{"nu"},
		linguist:     []string{"Nushell"},
		grammar:      nushell.Language,
		queries:      nushell.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "objc",
		aliases:    []string{"objective-c", "objectivec", "obj-c"},
		extensions: []string{"m"},
		linguist:   []string{"Objective-C"},
		grammar:    objc.Language,
		queries:    objc.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "ocaml",
		aliases:      []string{"ml", "mli"},
		extensions:   []string{"ml", "mli"},
		interpreters: []string{"ocaml"},
		linguist:     []string{"OCaml"},
		grammar:      ocaml.Language,
		queries:      ocaml.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "odin",
		aliases:    []string{"odinlang", "odin-lang"},
		extensions: []string{"odin"},
		linguist:   []string{"Odin"},
		grammar:    odin.Language,
		queries:    odin.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "opencl",
		aliases:    []string{"opencl-c"},
		extensions: []string{"opencl", "clcpp"},
		linguist:   []string{"OpenCL"},
		grammar:    opencl.Language,
		queries:    opencl.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "openscad",
		extensions: []string{"scad"},
		linguist:   []string{"OpenSCAD"},
		grammar:    openscad.Language,
		queries:    openscad.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "oracle",
		aliases:    []string{"plsql", "pl/sql"},
		extensions: []string{"pls", "pks", "pkb", "pck"},
		linguist:   []string{"PLSQL"},
		grammar:    oracle.Language,
		queries:    oracle.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "org",
		aliases:    []string{"org-mode", "orgmode"},
		extensions: []string{"org", "org_archive"},
		linguist:   []string{"Org"},
		grammar:    org.Language,
		queries:    org.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:         "pascal",
		aliases:      []string{"delphi", "objectpascal"},
		extensions:   []string{"pas", "dfm", "dpr", "lpr", "pascal", "pp"},
		interpreters: []string{"instantfpc"},
		linguist:     []string{"Pascal"},
		grammar:      pascal.Language,
		queries:      pascal.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "perl",
		aliases:      []string{"pl", "pm", "cperl"},
		extensions:   []string{"pl", "pm"},
		interpreters: []string{"perl"},
		linguist:     []string{"Perl"},
		grammar:      perl.Language,
		queries:      perl.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "php",
		aliases:      []string{"phplite", "php_only", "phponly"},
		extensions:   []string{"php", "phtml"},
		interpreters: []string{"php"},
		linguist:     []string{"PHP"},
		grammar:      phplite.Language,
		queries:      phplite.Queries,
		highlights:   []string{highlightsQuery},
		injections:   []string{injectionsQuery},
	},
	{
		name:       "plantuml",
		aliases:    []string{"puml"},
		extensions: []string{"puml", "iuml", "plantuml", "pu", "wsd"},
		linguist:   []string{"PlantUML"},
		grammar:    plantuml.Language,
		queries:    plantuml.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "plpgsql",
		linguist:   []string{"PLpgSQL"},
		grammar:    plpgsql.Language,
		queries:    plpgsql.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "po",
		aliases:    []string{"gettext"},
		extensions: []string{"po", "pot"},
		linguist:   []string{"Gettext Catalog"},
		grammar:    po.Language,
		queries:    po.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "pod",
		extensions: []string{"pod"},
		linguist:   []string{"Pod"},
		grammar:    pod.Language,
		queries:    pod.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "postgres",
		aliases:    []string{"postgresql", "pgsql", "pg"},
		extensions: []string{"pgsql"},
		grammar:    postgres.Language,
		queries:    postgres.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
		replacer:   postgres.Replacer,
	},
	{
		name:         "powershell",
		aliases:      []string{"ps1", "pwsh", "posh"},
		extensions:   []string{"ps1", "psm1", "psd1"},
		interpreters: []string{"pwsh"},
		linguist:     []string{"PowerShell"},
		grammar:      powershell.Language,
		queries:      powershell.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "prisma",
		extensions: []string{"prisma"},
		linguist:   []string{"Prisma"},
		grammar:    prisma.Language,
		queries:    prisma.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "prolog",
		extensions:   []string{"plt", "pro", "prolog", "yap"},
		interpreters: []string{"swipl", "yap"},
		linguist:     []string{"Prolog"},
		grammar:      prolog.Language,
		queries:      prolog.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "properties",
		aliases:    []string{"java-properties"},
		extensions: []string{"properties"},
		linguist:   []string{"Java Properties"},
		grammar:    properties.Language,
		queries:    properties.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "protobuf",
		aliases:    []string{"proto"},
		extensions: []string{"proto"},
		linguist:   []string{"Protocol Buffer"},
		grammar:    protobuf.Language,
		queries:    protobuf.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "pug",
		aliases:    []string{"jade"},
		extensions: []string{"pug", "jade"},
		linguist:   []string{"Pug"},
		grammar:    pug.Language,
		queries:    pug.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "puppet",
		filenames:  []string{"Modulefile"},
		linguist:   []string{"Puppet"},
		grammar:    puppet.Language,
		queries:    puppet.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "purescript",
		aliases:    []string{"purs"},
		extensions: []string{"purs"},
		linguist:   []string{"PureScript"},
		grammar:    purescript.Language,
		queries:    purescript.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "python",
		aliases:      []string{"py", "py3", "python3", "pythonlite"},
		extensions:   []string{"py", "pyi", "pyw"},
		interpreters: []string{"python", "python3", "python2"},
		linguist:     []string{"Python"},
		grammar:      pythonlite.Language,
		queries:      pythonlite.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "r",
		aliases:      []string{"rscript", "splus"},
		extensions:   []string{"r"},
		interpreters: []string{"Rscript"},
		linguist:     []string{"R"},
		grammar:      r.Language,
		queries:      r.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "raku",
		aliases:      []string{"perl6", "perl-6", "rakumod"},
		extensions:   []string{"6pl", "6pm", "nqp", "p6", "p6l", "p6m", "pl6", "pm6", "raku", "rakumod"},
		interpreters: []string{"perl6", "raku", "rakudo"},
		linguist:     []string{"Raku"},
		grammar:      raku.Language,
		queries:      raku.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "razor",
		aliases:    []string{"cshtml", "blazor", "aspnetcorerazor"},
		extensions: []string{"cshtml", "razor"},
		linguist:   []string{"HTML+Razor"},
		grammar:    razor.Language,
		queries:    razor.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "regex",
		aliases:    []string{"regexp"},
		linguist:   []string{"Regular Expression"},
		grammar:    regex.Language,
		queries:    regex.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "rego",
		aliases:    []string{"opa", "open-policy-agent"},
		extensions: []string{"rego"},
		linguist:   []string{"Open Policy Agent"},
		grammar:    rego.Language,
		queries:    rego.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "rescript",
		aliases:    []string{"res", "resi"},
		extensions: []string{"res", "resi"},
		linguist:   []string{"ReScript"},
		grammar:    rescript.Language,
		queries:    rescript.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "rocq",
		extensions: []string{"coq"},
		linguist:   []string{"Rocq Prover"},
		grammar:    rocq.Language,
		queries:    rocq.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "roff",
		extensions: []string{"roff", "man", "mdoc", "tmac", "1", "2", "3", "4", "5", "6", "7", "8", "9", "1m", "1x", "3pm", "3x"},
		linguist:   []string{"Roff", "Roff Manpage"},
		grammar:    roff.Language,
		queries:    roff.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "rst",
		aliases:    []string{"restructuredtext"},
		extensions: []string{"rst"},
		linguist:   []string{"reStructuredText"},
		grammar:    rst.Language,
		queries:    rst.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:         "ruby",
		aliases:      []string{"rb", "rubylite"},
		extensions:   []string{"rb", "rake", "gemspec", "ru"},
		filenames:    []string{"Rakefile", "Gemfile", "Guardfile", "Vagrantfile"},
		interpreters: []string{"ruby"},
		linguist:     []string{"Ruby"},
		grammar:      rubylite.Language,
		queries:      rubylite.Queries,
		highlights:   []string{highlightsQuery},
		injections:   []string{injectionsQuery},
	},
	{
		name:       "rust",
		aliases:    []string{"rs", "rustlite"},
		extensions: []string{"rs"},
		linguist:   []string{"Rust"},
		grammar:    rustlite.Language,
		queries:    rustlite.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "sas",
		extensions: []string{"sas"},
		linguist:   []string{"SAS"},
		grammar:    sas.Language,
		queries:    sas.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "sass",
		extensions: []string{"sass"},
		linguist:   []string{"Sass"},
		grammar:    sass.Language,
		queries:    sass.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "scala",
		aliases:      []string{"sc", "sbt"},
		extensions:   []string{"scala", "sc", "sbt"},
		interpreters: []string{"scala"},
		linguist:     []string{"Scala"},
		grammar:      scala.Language,
		queries:      scala.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "scheme",
		aliases:      []string{"racket", "scm", "rkt", "guile"},
		extensions:   []string{"scm", "sch", "sld", "sls", "sps", "ss", "rkt", "rktd", "rktl", "scrbl"},
		interpreters: []string{"scheme", "guile", "bigloo", "chicken", "csi", "gosh", "r6rs", "racket"},
		linguist:     []string{"Scheme", "Racket"},
		grammar:      scheme.Language,
		queries:      scheme.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "scss",
		extensions: []string{"scss"},
		linguist:   []string{"SCSS"},
		grammar:    scss.Language,
		queries:    scss.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "shell",
		aliases:      []string{"sh", "bash", "zsh"},
		extensions:   []string{"sh", "bash", "zsh"},
		filenames:    []string{".bashrc", ".bash_profile", ".profile", ".zshrc", "PKGBUILD"},
		interpreters: []string{"bash", "sh", "zsh"},
		linguist:     []string{"Shell"},
		grammar:      shell.Language,
		queries:      shell.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "shellsession",
		aliases:    []string{"console", "shell-session", "sh-session"},
		extensions: []string{"sh-session"},
		linguist:   []string{"ShellSession"},
		grammar:    shellsession.Language,
		queries:    shellsession.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "slim",
		extensions: []string{"slim"},
		linguist:   []string{"Slim"},
		grammar:    slim.Language,
		queries:    slim.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:         "smalltalk",
		aliases:      []string{"pharo"},
		extensions:   []string{"st"},
		interpreters: []string{"gst"},
		linguist:     []string{"Smalltalk"},
		grammar:      smalltalk.Language,
		queries:      smalltalk.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "smarty",
		extensions: []string{"tpl", "smarty"},
		linguist:   []string{"Smarty"},
		grammar:    smarty.Language,
		queries:    smarty.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "solidity",
		aliases:    []string{"sol"},
		extensions: []string{"sol"},
		linguist:   []string{"Solidity"},
		grammar:    solidity.Language,
		queries:    solidity.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "sparql",
		aliases:    []string{"rq"},
		extensions: []string{"sparql", "rq"},
		linguist:   []string{"SPARQL"},
		grammar:    sparql.Language,
		queries:    sparql.Queries,
		highlights: []string{highlightsQuery},
		source:     "https://github.com/GordianDziwis/tree-sitter-sparql",
	},
	{
		name:       "sql",
		extensions: []string{"sql"},
		linguist:   []string{"SQL"},
		grammar:    sql.Language,
		queries:    sql.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "sqlite3",
		aliases:    []string{"sqlite"},
		extensions: []string{"sqlite3"},
		grammar:    sqlite3.Language,
		queries:    sqlite3.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "sqlserver",
		aliases:    []string{"mssql", "tsql", "t-sql"},
		extensions: []string{"tsql"},
		linguist:   []string{"TSQL"},
		grammar:    sqlserver.Language,
		queries:    sqlserver.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:         "standardml",
		extensions:   []string{"sml", "sig", "fun"},
		interpreters: []string{"sml", "smlnj", "poly"},
		linguist:     []string{"Standard ML"},
		grammar:      standardml.Language,
		queries:      standardml.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "starlark",
		aliases:    []string{"bazel", "bzl"},
		extensions: []string{"bzl", "star"},
		filenames:  []string{"BUCK", "BUILD", "BUILD.bazel", "MODULE.bazel", "Tiltfile", "WORKSPACE", "WORKSPACE.bazel", "WORKSPACE.bzlmod"},
		linguist:   []string{"Starlark"},
		grammar:    starlark.Language,
		queries:    starlark.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "stylus",
		aliases:    []string{"styl"},
		extensions: []string{"styl", "stylus"},
		linguist:   []string{"Stylus"},
		grammar:    stylus.Language,
		queries:    stylus.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "surrealql",
		aliases:    []string{"surrealdb", "surql"},
		extensions: []string{"surql", "surrealql"},
		grammar:    surrealdb.Language,
		queries:    surrealdb.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "svelte",
		extensions: []string{"svelte"},
		linguist:   []string{"Svelte"},
		grammar:    svelte.Language,
		queries:    svelte.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "swift",
		extensions: []string{"swift"},
		linguist:   []string{"Swift"},
		grammar:    swift.Language,
		queries:    swift.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "tcl",
		aliases:      []string{"sdc", "xdc"},
		extensions:   []string{"tcl", "adp", "sdc", "tm", "xdc"},
		filenames:    []string{"owh", "starfield"},
		interpreters: []string{"tclsh", "wish"},
		linguist:     []string{"Tcl"},
		grammar:      tcl.Language,
		queries:      tcl.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "tex",
		aliases:    []string{"latex"},
		extensions: []string{"tex", "sty", "cls", "ltx"},
		linguist:   []string{"TeX"},
		grammar:    tex.Language,
		queries:    tex.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "textile",
		extensions: []string{"textile"},
		linguist:   []string{"Textile"},
		grammar:    textile.Language,
		queries:    textile.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "thrift",
		extensions: []string{"thrift"},
		linguist:   []string{"Thrift"},
		grammar:    thrift.Language,
		queries:    thrift.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "tla",
		aliases:    []string{"tlaplus", "tla+", "pluscal"},
		extensions: []string{"tla"},
		linguist:   []string{"TLA"},
		grammar:    tla.Language,
		queries:    tla.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "toml",
		extensions: []string{"toml"},
		filenames:  []string{"Cargo.lock", "Gopkg.lock", "Pipfile", "poetry.lock", "uv.lock"},
		linguist:   []string{"TOML"},
		grammar:    toml.Language,
		queries:    toml.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "trino",
		aliases:    []string{"presto", "athena"},
		extensions: []string{"trino"},
		grammar:    trino.Language,
		queries:    trino.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "twig",
		extensions: []string{"twig"},
		linguist:   []string{"Twig"},
		grammar:    twig.Language,
		queries:    twig.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "typescript",
		aliases:    []string{"ts", "mts", "cts", "tsx", "typescriptlite"},
		extensions: []string{"ts", "mts", "cts", "tsx"},
		linguist:   []string{"TypeScript", "TSX"},
		grammar:    typescriptlite.Language,
		queries:    typescriptlite.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "typst",
		aliases:    []string{"typ"},
		extensions: []string{"typ", "typst"},
		linguist:   []string{"Typst"},
		grammar:    typst.Language,
		queries:    typst.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "usql",
		grammar:    usql.Language,
		queries:    usql.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:         "v",
		aliases:      []string{"vlang"},
		extensions:   []string{"vv"},
		filenames:    []string{"v.mod"},
		interpreters: []string{"v"},
		linguist:     []string{"V"},
		grammar:      v.Language,
		queries:      v.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "vala",
		extensions:   []string{"vala", "vapi"},
		interpreters: []string{"vala"},
		linguist:     []string{"Vala"},
		grammar:      vala.Language,
		queries:      vala.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "vba",
		extensions: []string{"bas", "frm", "vba"},
		linguist:   []string{"VBA"},
		grammar:    vba.Language,
		queries:    vba.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "vbnet",
		aliases:    []string{"vb.net", "vb"},
		extensions: []string{"vb", "vbhtml"},
		linguist:   []string{"Visual Basic .NET"},
		grammar:    vbnet.Language,
		queries:    vbnet.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "vbscript",
		extensions: []string{"vbs", "vbscript"},
		linguist:   []string{"VBScript"},
		grammar:    vbscript.Language,
		queries:    vbscript.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "velocity",
		aliases:    []string{"vm"},
		extensions: []string{"vm", "vtl"},
		linguist:   []string{"Velocity Template Language"},
		grammar:    velocity.Language,
		queries:    velocity.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "verilog",
		aliases:    []string{"systemverilog", "sv", "svh", "vh"},
		extensions: []string{"v", "veo", "sv", "svh", "vh"},
		linguist:   []string{"Verilog", "SystemVerilog"},
		grammar:    verilog.Language,
		queries:    verilog.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "vhdl",
		aliases:    []string{"vhd"},
		extensions: []string{"vhd", "vhdl", "vhf", "vhi", "vho", "vhs", "vht", "vhw"},
		linguist:   []string{"VHDL"},
		grammar:    vhdl.Language,
		queries:    vhdl.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "vimscript",
		aliases:    []string{"vim", "viml", "nvim"},
		extensions: []string{"vim", "vmb"},
		filenames:  []string{".exrc", ".gvimrc", ".nvimrc", ".vimrc", "_vimrc", "gvimrc", "nvimrc", "vimrc"},
		linguist:   []string{"Vim script"},
		grammar:    vimscript.Language,
		queries:    vimscript.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "vue",
		extensions: []string{"vue"},
		linguist:   []string{"Vue"},
		grammar:    vue.Language,
		queries:    vue.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "webassembly",
		aliases:    []string{"wasm", "wast", "wat"},
		extensions: []string{"wat", "wast"},
		linguist:   []string{"WebAssembly"},
		grammar:    webassembly.Language,
		queries:    webassembly.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "wgsl",
		extensions: []string{"wgsl"},
		linguist:   []string{"WGSL"},
		grammar:    wgsl.Language,
		queries:    wgsl.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "wikitext",
		extensions: []string{"wikitext", "mediawiki", "wiki"},
		linguist:   []string{"Wikitext"},
		grammar:    wikitext.Language,
		queries:    wikitext.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:         "wolfram",
		extensions:   []string{"wl", "wls", "wlt", "mt", "ma", "mathematica"},
		interpreters: []string{"wolframscript", "wolfram", "WolframKernel", "MathKernel", "MathematicaScript", "math"},
		linguist:     []string{"Wolfram Language"},
		grammar:      wolfram.Language,
		queries:      wolfram.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "xml",
		aliases:    []string{"svg", "xsd", "xsl", "xslt", "plist", "rss"},
		extensions: []string{"xml", "svg", "xsd", "xsl", "xslt", "plist", "rss", "wsdl", "csproj"},
		linguist:   []string{"XML", "SVG", "XML Property List", "XSLT"},
		grammar:    xml.Language,
		queries:    xml.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "yaml",
		aliases:    []string{"yml"},
		extensions: []string{"yaml", "yml"},
		filenames:  []string{".clang-format", ".clang-tidy"},
		linguist:   []string{"YAML"},
		grammar:    yaml.Language,
		queries:    yaml.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "yql",
		aliases:    []string{"ydb"},
		extensions: []string{"yql"},
		grammar:    ydb.Language,
		queries:    ydb.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "zig",
		aliases:    []string{"zon"},
		extensions: []string{"zig", "zon"},
		linguist:   []string{"Zig"},
		grammar:    zig.Language,
		queries:    zig.Queries,
		highlights: []string{highlightsQuery},
	},
}

// findLanguage returns the language of a name or an alias, ignoring case.
// A name that is neither, such as a fence word of Markdown, finds the
// language of its name in Linguist, which the package fence gives (D146).
func findLanguage(name string) (*language, bool) {
	name = strings.ToLower(strings.TrimSpace(name))
	for _, l := range languages {
		if l.name == name || slices.Contains(l.aliases, name) {
			return l, true
		}
	}
	if lang, ok := fence.Lookup(name); ok {
		for _, l := range languages {
			if slices.Contains(l.linguist, lang) {
				return l, true
			}
		}
	}
	return nil, false
}

// detectLanguage returns the language of a file from its name, and then
// from the #! line of its text. It returns false when it finds none.
func detectLanguage(name string, src []byte) (*language, bool) {
	if name != "" {
		base := filepath.Base(name)
		for _, l := range languages {
			if slices.Contains(l.filenames, base) {
				return l, true
			}
		}
		// the longest extension comes first, so page.blade.php is blade and
		// not php
		for _, ext, ok := strings.Cut(strings.ToLower(base), "."); ok; _, ext, ok = strings.Cut(ext, ".") {
			for _, l := range languages {
				if slices.Contains(l.extensions, ext) {
					return l, true
				}
			}
		}
	}
	if interpreter := shebang(src); interpreter != "" {
		for _, l := range languages {
			if slices.Contains(l.interpreters, interpreter) {
				return l, true
			}
		}
	}
	return nil, false
}

// shebang returns the command of the #! line at the start of src, such as
// python3 for "#!/usr/bin/env python3" or for "#!/usr/bin/python3 -u". It
// returns "" when src does not start with #!.
func shebang(src []byte) string {
	if !bytes.HasPrefix(src, []byte("#!")) {
		return ""
	}
	line, _, _ := bytes.Cut(src[2:], []byte("\n"))
	fields := strings.Fields(string(line))
	if len(fields) == 0 {
		return ""
	}
	command := path.Base(fields[0])
	if command == "env" {
		command = ""
		for _, f := range fields[1:] {
			// env -S and the assignments of env come before the command
			if strings.HasPrefix(f, "-") || strings.Contains(f, "=") {
				continue
			}
			command = path.Base(f)
			break
		}
	}
	// a version, as in python3.12, does not change the language
	if i := strings.IndexFunc(command, func(r rune) bool { return r == '.' }); i > 0 {
		command = command[:i]
	}
	return command
}

// readQueries joins the queries of paths in the queries of a language. A
// path that the grammar package does not hold is an error of the table, and
// the test of the command finds it.
func (l *language) readQueries(paths []string) (string, error) {
	var b strings.Builder
	for _, p := range paths {
		data, err := fs.ReadFile(l.queries, path.Join("queries", p))
		if err != nil {
			return "", err
		}
		b.Write(data)
		b.WriteString("\n")
	}
	return b.String(), nil
}
