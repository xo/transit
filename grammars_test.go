package transit_test

import (
	"os"
	"path/filepath"
	"testing"
)

// These tests read the repository and not the package, as the tests of
// docs_test.go do.

// smallGrammars are the folders under grammars/ of the small grammars that
// xo writes for the code blocks of Markdown (D145, D157, D158, D159, D167).
var smallGrammars = []string{
	"asm",
	"awk",
	"batchfile",
	"clite",
	"clojure",
	"cmake",
	"coffeescript",
	"commonlisp",
	"cpplite",
	"crystal",
	"csharp",
	"css",
	"csv",
	"d",
	"dart",
	"diff",
	"dockerfile",
	"dot",
	"dotenv",
	"elisp",
	"elixir",
	"elm",
	"erlang",
	"fish",
	"fortran",
	"fsharp",
	"gherkin",
	"gitconfig",
	"gitignore",
	"gleam",
	"glsl",
	"golite",
	"graphqllite",
	"groovy",
	"handlebars",
	"haskell",
	"hcl",
	"htmllite",
	"http",
	"ini",
	"javalite",
	"javascriptlite",
	"jinja",
	"jsonlite",
	"jsonnet",
	"julia",
	"kotlin",
	"less",
	"liquid",
	"lua",
	"makefile",
	"markdown",
	"matlab",
	"mermaid",
	"nginx",
	"nim",
	"nix",
	"nushell",
	"objc",
	"ocaml",
	"pascal",
	"perl",
	"phplite",
	"powershell",
	"prisma",
	"prolog",
	"protobuf",
	"pythonlite",
	"r",
	"raku",
	"regex",
	"rst",
	"rubylite",
	"rustlite",
	"sass",
	"scala",
	"scheme",
	"scss",
	"shell",
	"shellsession",
	"solidity",
	"starlark",
	"svelte",
	"swift",
	"tcl",
	"tex",
	"thrift",
	"toml",
	"twig",
	"typescriptlite",
	"vba",
	"vbnet",
	"verilog",
	"vhdl",
	"vimscript",
	"vue",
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
