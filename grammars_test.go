package transit_test

import (
	"encoding/json"
	"errors"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	golang "github.com/xo/transit/generate/backend/go"
)

// These tests read the repository and not the package, as the tests of
// docs_test.go do.

// smallGrammars are the folders under grammars/ of the small grammars that
// xo writes for the code blocks of Markdown (D145, D157, D158, D159, D167, D169, D173).
var smallGrammars = []string{
	"abap",
	"actionscript",
	"ada",
	"agda",
	"antlr",
	"apacheconf",
	"apex",
	"applescript",
	"asciidoc",
	"asm",
	"astro",
	"autohotkey",
	"awk",
	"batchfile",
	"bibtex",
	"bicep",
	"blade",
	"capnp",
	"clite",
	"clojure",
	"cmake",
	"cobol",
	"coffeescript",
	"commonlisp",
	"cpplite",
	"crystal",
	"csharp",
	"css",
	"csv",
	"cuda",
	"cue",
	"d",
	"dart",
	"diff",
	"dockerfile",
	"dot",
	"dotenv",
	"ebnf",
	"elisp",
	"elixir",
	"elm",
	"erlang",
	"fennel",
	"fish",
	"forth",
	"fortran",
	"freemarker",
	"fsharp",
	"gas",
	"gdscript",
	"gherkin",
	"gitconfig",
	"gitignore",
	"gleam",
	"glsl",
	"golite",
	"gotemplate",
	"graphqllite",
	"groovy",
	"hack",
	"haml",
	"handlebars",
	"hare",
	"haskell",
	"haxe",
	"hcl",
	"heex",
	"hlsl",
	"htmllite",
	"http",
	"idris",
	"ini",
	"javalite",
	"javascriptlite",
	"jinja",
	"jq",
	"jsonlite",
	"jsonnet",
	"jsp",
	"julia",
	"just",
	"kdl",
	"kotlin",
	"lean",
	"less",
	"linkerscript",
	"liquid",
	"llvm",
	"lua",
	"luau",
	"makefile",
	"markdown",
	"matlab",
	"mdx",
	"mermaid",
	"meson",
	"metal",
	"mojo",
	"mustache",
	"nextflow",
	"nginx",
	"nim",
	"ninja",
	"nix",
	"nushell",
	"objc",
	"ocaml",
	"odin",
	"opencl",
	"openscad",
	"org",
	"pascal",
	"perl",
	"phplite",
	"plantuml",
	"po",
	"pod",
	"powershell",
	"prisma",
	"prolog",
	"properties",
	"protobuf",
	"pug",
	"puppet",
	"purescript",
	"pythonlite",
	"r",
	"raku",
	"razor",
	"regex",
	"rego",
	"rescript",
	"rocq",
	"roff",
	"rst",
	"rubylite",
	"rustlite",
	"sas",
	"sass",
	"scala",
	"scheme",
	"scss",
	"shell",
	"shellsession",
	"slim",
	"smalltalk",
	"smarty",
	"solidity",
	"standardml",
	"starlark",
	"stylus",
	"svelte",
	"swift",
	"tcl",
	"tex",
	"textile",
	"thrift",
	"tla",
	"toml",
	"twig",
	"typescriptlite",
	"typst",
	"v",
	"vala",
	"vba",
	"vbnet",
	"vbscript",
	"velocity",
	"verilog",
	"vhdl",
	"vimscript",
	"vue",
	"webassembly",
	"wgsl",
	"wikitext",
	"wolfram",
	"xml",
	"yaml",
	"zig",
}

// maxSmallParser is the largest size of the parser.go of a small grammar,
// 1 MB (D147).
const maxSmallParser = 1_000_000

// TestSmallGrammarSize makes sure that the parser.go of each small grammar
// is at most 1 MB (D147).
func TestSmallGrammarSize(t *testing.T) {
	t.Parallel()
	for _, name := range smallGrammars {
		info, err := os.Stat(filepath.Join("grammars", name, "parser.go"))
		switch {
		case err != nil:
			t.Errorf("%s: %v", name, err)
		case info.Size() > maxSmallParser:
			t.Errorf("%s: parser.go is %d bytes, and the limit is %d bytes", name, info.Size(), maxSmallParser)
		}
	}
}

// grammarEntry is the part of an entry of grammars/grammars.json that names
// the grammar and its folder.
type grammarEntry struct {
	Name       string `json:"name"`
	Package    string `json:"package"`
	Repository string `json:"repository"`
	Path       string `json:"path"`
	Set        string `json:"set"`
}

// xoRepository is the repository of an entry of a grammar that xo writes
// (D42).
const xoRepository = "https://github.com/xo/transit"

// folder returns the folder of the package of the grammar, relative to the
// root, as docs/GRAMMAR.md lays it out. The path of a grammar that xo writes
// is its folder. For another grammar, the repository names the folder of the
// module, and the path names the folder of the package in it.
func (e grammarEntry) folder() string {
	if e.Repository == xoRepository {
		return e.Path
	}
	return path.Join("grammars", golang.ModuleFolderName(e.Repository), golang.GrammarFolder(e.Path))
}

// TestEveryGrammarFolderHasAnEntry makes sure that each folder in grammars/
// has an entry in grammars/grammars.json, and that each entry has a folder,
// as docs/GRAMMAR.md says.
//
// A folder in grammars/ is a module, which can hold several packages, and
// each package has an entry. When entries of two repositories give one
// folder, the tree-sitter.json of the module names the repository of the
// entry that counts (D106, D122). A grammar of the golden stage has an entry
// and no Go package, so only the entry of a fixture grammar and the entry of
// a grammar that xo writes need a folder.
func TestEveryGrammarFolderHasAnEntry(t *testing.T) {
	t.Parallel()
	var rec struct {
		Grammars []grammarEntry `json:"grammars"`
	}
	if err := json.Unmarshal([]byte(read(t, filepath.Join("grammars", "grammars.json"))), &rec); err != nil {
		t.Fatalf("decoding grammars/grammars.json: %v", err)
	}
	packages := grammarPackages(t)
	for folder, pkg := range packages {
		i := slices.IndexFunc(rec.Grammars, func(e grammarEntry) bool {
			return e.folder() == folder && e.Name == pkg.name && (pkg.repository == "" || strings.EqualFold(e.Repository, pkg.repository))
		})
		if i < 0 {
			t.Errorf("%s: grammars/grammars.json has no entry for the grammar %s of the repository %q in this folder", folder, pkg.name, pkg.repository)
			continue
		}
		e := rec.Grammars[i]
		if e.Repository == xoRepository {
			continue
		}
		want, err := golang.PackageName(folder)
		if err != nil {
			t.Errorf("%s: %v", folder, err)
			continue
		}
		if e.Package != want {
			t.Errorf("%s: the entry in grammars/grammars.json names the package %s, and the folder gives %s", folder, e.Package, want)
		}
	}
	for _, e := range rec.Grammars {
		if _, ok := packages[e.folder()]; !ok && (e.Set == "fixture" || e.Repository == xoRepository) {
			t.Errorf("grammars/grammars.json: the entry %s of %s has no grammar package in the folder %s", e.Name, e.Repository, e.folder())
		}
	}
}

// grammarPackage is a grammar package under grammars/.
type grammarPackage struct {
	// name is the name in its grammar.json.
	name string
	// repository is the repository that the tree-sitter.json of its module
	// names, or empty when the module has no such file, as graphql.
	repository string
}

// grammarPackages returns the grammar packages under grammars/ by their
// folder. A package is a folder that holds a grammar.json. A folder in
// grammars/ that holds no package fails the test.
func grammarPackages(t *testing.T) map[string]grammarPackage {
	t.Helper()
	modules, err := os.ReadDir("grammars")
	if err != nil {
		t.Fatal(err)
	}
	packages := map[string]grammarPackage{}
	for _, m := range modules {
		if !m.IsDir() {
			continue
		}
		module := path.Join("grammars", m.Name())
		var config struct {
			Metadata struct {
				Links struct {
					Repository string `json:"repository"`
				} `json:"links"`
			} `json:"metadata"`
		}
		readJSON(t, path.Join(module, "tree-sitter.json"), &config)
		folders := []string{module}
		children, err := os.ReadDir(module)
		if err != nil {
			t.Fatal(err)
		}
		for _, c := range children {
			if c.IsDir() {
				folders = append(folders, path.Join(module, c.Name()))
			}
		}
		found := false
		for _, folder := range folders {
			var grammar struct {
				Name string `json:"name"`
			}
			if !readJSON(t, path.Join(folder, "grammar.json"), &grammar) {
				continue
			}
			found = true
			packages[folder] = grammarPackage{name: grammar.Name, repository: config.Metadata.Links.Repository}
		}
		if !found {
			t.Errorf("%s holds no grammar package: no grammar.json is in it or in a folder of it", module)
		}
	}
	return packages
}

// readJSON decodes the JSON file name into v, and reports whether the file
// exists.
func readJSON(t *testing.T, name string, v any) bool {
	t.Helper()
	b, err := os.ReadFile(name)
	if errors.Is(err, fs.ErrNotExist) {
		return false
	}
	if err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(b, v); err != nil {
		t.Fatalf("decoding %s: %v", name, err)
	}
	return true
}
