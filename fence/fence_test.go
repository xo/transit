package fence_test

import (
	"fmt"
	"strings"
	"testing"

	"github.com/xo/transit/fence"
)

func TestLookup(t *testing.T) {
	tests := []struct {
		word string
		name string
	}{
		// the fence words of the backlog item on the small grammars
		{"sh", "Shell"},
		{"bash", "Shell"},
		{"shell", "Shell"},
		{"zsh", "Shell"},
		{"console", "ShellSession"},
		{"json", "JSON"},
		{"jsonc", "JSON with Comments"},
		{"jsonl", "JSON"},
		{"yaml", "YAML"},
		{"yml", "YAML"},
		{"js", "JavaScript"},
		{"javascript", "JavaScript"},
		{"jsx", "JavaScript"},
		{"node", "JavaScript"},
		{"py", "Python"},
		{"python", "Python"},
		{"ts", "TypeScript"},
		{"typescript", "TypeScript"},
		{"tsx", "TSX"},
		{"html", "HTML"},
		{"xhtml", "HTML"},
		{"css", "CSS"},
		{"md", "Markdown"},
		{"markdown", "Markdown"},
		{"sql", "SQL"},
		{"dockerfile", "Dockerfile"},
		{"containerfile", "Dockerfile"},
		{"go", "Go"},
		{"golang", "Go"},
		{"diff", "Diff"},
		{"patch", "Diff"},
		{"toml", "TOML"},
		{"xml", "XML"},
		{"svg", "SVG"},
		{"xsd", "XML"},
		{"rust", "Rust"},
		{"rs", "Rust"},
		{"c", "C"},
		{"c++", "C++"},
		{"text", "Text"},
		// a name with a space matches with a dash, as in Linguist
		{"protocol-buffer", "Protocol Buffer"},
		// the case of the word does not matter
		{"Go", "Go"},
		{"YAML", "YAML"},
		// the cuts
		{"rust,ignore", "Rust"},
		{"rust{.line-numbers}", "Rust"},
		{"python title", "Python"},
		{"python\tx", "Python"},
		{"  go", "Go"},
		// the attributes of Pandoc
		{"{.python}", "Python"},
		{"{ .python .numberLines }", "Python"},
		{"{python}", "Python"},
		{".py", "Python"},
		// a word that two languages claim equally is not in the table
		{"txt", ""},
		{"h", ""},
		// words that are not in the table
		{"", ""},
		{" ", ""},
		{"{", ""},
		{"{}", ""},
		{".", ""},
		{",rust", ""},
		{"..py", ""},
		{"nosuchlanguage", ""},
		{"go-lang", ""},
	}
	for _, test := range tests {
		name, ok := fence.Lookup(test.word)
		if name != test.name || ok != (test.name != "") {
			t.Errorf("Lookup(%q): expected %q, %t, got %q, %t", test.word, test.name, test.name != "", name, ok)
		}
	}
}

func TestNames(t *testing.T) {
	names := fence.Names()
	if len(names) == 0 {
		t.Fatal("expected names, got none")
	}
	seen := make(map[string]bool, len(names))
	for _, name := range names {
		if seen[name] {
			t.Errorf("expected each name once, got %q twice", name)
		}
		seen[name] = true
		// Linguist gives each language the alias of its name in
		// lowercase, with a dash for each space.
		alias := strings.ToLower(strings.ReplaceAll(name, " ", "-"))
		if got, ok := fence.Lookup(alias); got != name || !ok {
			t.Errorf("Lookup(%q): expected %q, true, got %q, %t", alias, name, got, ok)
		}
	}
	for _, name := range []string{"Go", "Shell", "YAML", "Text"} {
		if !seen[name] {
			t.Errorf("expected %q in Names", name)
		}
	}
	names[0] = "changed"
	if fence.Names()[0] == "changed" {
		t.Error("expected Names to return a copy")
	}
}

func ExampleLookup() {
	for _, word := range []string{"sh", "yml", "rust,ignore", "{.python}", "nosuchlanguage"} {
		name, ok := fence.Lookup(word)
		fmt.Printf("%s: %q %t\n", word, name, ok)
	}
	// Output:
	// sh: "Shell" true
	// yml: "YAML" true
	// rust,ignore: "Rust" true
	// {.python}: "Python" true
	// nosuchlanguage: "" false
}
