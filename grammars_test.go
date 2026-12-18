package transit_test

import (
	"os"
	"path/filepath"
	"testing"
)

// These tests read the repository and not the package, as the tests of
// docs_test.go do.

// smallGrammars are the folders under grammars/ of the small grammars that
// xo writes for the code blocks of Markdown (D145, D157, D158).
var smallGrammars = []string{
	"batchfile",
	"clite",
	"cpplite",
	"csharp",
	"css",
	"diff",
	"dockerfile",
	"dotenv",
	"gitconfig",
	"gitignore",
	"golite",
	"graphqllite",
	"hcl",
	"htmllite",
	"ini",
	"javalite",
	"javascriptlite",
	"jsonlite",
	"kotlin",
	"lua",
	"makefile",
	"markdown",
	"nginx",
	"phplite",
	"powershell",
	"protobuf",
	"pythonlite",
	"rubylite",
	"rustlite",
	"shell",
	"shellsession",
	"swift",
	"toml",
	"typescriptlite",
	"xml",
	"yaml",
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
