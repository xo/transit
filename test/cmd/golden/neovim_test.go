package main

import (
	"context"
	"io"
	"maps"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
)

// TestScanPredicates makes sure that the scan finds each predicate and
// directive, and skips the strings, the comments and the other tokens of a
// query.
func TestScanPredicates(t *testing.T) {
	t.Parallel()
	src := `; (#lua-match? @a "comment")
((identifier) @a (#lua-match? @a "^(#trim! %d\"(#gsub! ")) ; (#offset! @a 0 1 0 -1)
"(" @open "#" @hash
((a) @b
  ( ; a comment between the two
    #offset! @b 0 1 0 -1))
((a) . (b) (.has-parent? @b "c"))
("(#kind-eq? @a b)" #vim-match?)
`
	got, err := scanPredicates(src)
	if err != nil {
		t.Fatal(err)
	}
	if want := []string{"#lua-match?", "#offset!", "#has-parent?"}; !slices.Equal(got, want) {
		t.Errorf("expected %q, got: %q", want, got)
	}
	if _, err := scanPredicates("(a)\n\"no end"); err == nil || !strings.Contains(err.Error(), "line 2") {
		t.Errorf("expected an error for the string on line 2, got: %v", err)
	}
}

// TestScanQueries makes sure that the scan reads the .scm files in the two
// folders of queries and in the folders in them, and that it fails on a name
// that it does not know.
func TestScanQueries(t *testing.T) {
	t.Parallel()
	dir := t.TempDir()
	writeFiles(t, dir, map[string]string{
		"queries/highlights.scm":       `((a) @a (#lua-match? @a "x") (#lua-match? @a "y") (#eq? @a "z"))`,
		"queries/locals.scm":           `((a) @a (#eq? @a "z"))`,
		"queries/notes.txt":            `((a) @a (#trim! @a))`,
		"queries/x/folds.scm":          `((a) @a (#trim! @a))`,
		"nvim-queries/x/highlight.scm": `((a) @a (#trim! @a))`,
		"other/highlights.scm":         `((a) @a (#trim! @a))`,
	})
	names := map[string]bool{"#lua-match?": true, "#trim!": true}
	got, err := scanQueries(dir, names)
	if err != nil {
		t.Fatal(err)
	}
	want := map[string]map[string]int{
		"queries/highlights.scm":       {"#lua-match?": 2},
		"queries/x/folds.scm":          {"#trim!": 1},
		"nvim-queries/x/highlight.scm": {"#trim!": 1},
	}
	if !maps.EqualFunc(got, want, maps.Equal[map[string]int, map[string]int]) {
		t.Errorf("expected %v, got: %v", want, got)
	}
	delete(names, "#trim!")
	if _, err := scanQueries(dir, names); err == nil || !strings.Contains(err.Error(), "#trim! is not a known name") {
		t.Errorf("expected an error for the unknown name #trim!, got: %v", err)
	}
}

// TestTransitReads makes sure that the check knows which query files transit
// reads.
func TestTransitReads(t *testing.T) {
	t.Parallel()
	for file, want := range map[string]bool{
		"queries/highlights.scm":           true,
		"queries/html_tags/injections.scm": true,
		"queries/locals.scm":               true,
		"queries/tags.scm":                 true,
		"queries/folds.scm":                false,
		"queries/neovim/highlights.scm":    false,
		"nvim-queries/zsh/highlights.scm":  false,
	} {
		if got := transitReads(file); got != want {
			t.Errorf("%s: expected %t, got: %t", file, want, got)
		}
	}
}

// TestCandidateOf makes sure that a row that names a folder wins over the row
// of the whole repository.
func TestCandidateOf(t *testing.T) {
	t.Parallel()
	candidates := []candidate{
		{repo: "a/hcl", title: "hcl"},
		{repo: "a/hcl", path: "dialects/terraform", title: "terraform"},
	}
	for p, want := range map[string]string{".": "hcl", "dialects/terraform": "terraform"} {
		c, err := candidateOf(grammar{Name: want, Repository: "https://github.com/a/hcl", Path: p}, candidates)
		if err != nil {
			t.Fatal(err)
		}
		if c.title != want {
			t.Errorf("%s: expected the row %s, got: %s", p, want, c.title)
		}
	}
	if _, err := candidateOf(grammar{Repository: "https://github.com/b/hcl", Path: "."}, candidates); err == nil {
		t.Error("expected an error for a grammar with no row, got none")
	}
}

// neovimDoc is a small docs/NEOVIM.md that matches neovimScan.
const neovimDoc = `# Queries written for Neovim

## The names of the Neovim dialect

| Name | Kind |
| --- | --- |
| ` + "`#lua-match?`, `#not-lua-match?`" + ` | predicate |
| ` + "`#trim!`" + ` | directive |

## The grammars that need Neovim support

2 grammars use a Neovim predicate or directive, 5 times in 3 files. 1 of
them use one in a query file that transit reads. These 1 grammars need Neovim
support:

| Tier | Grammar | Query files | Names and uses |
| --- | --- | --- | --- |
| 1 | julia | ` + "`queries/highlights.scm`, `queries/indents.scm` | `#lua-match?` 3, `#trim!` 1" + ` |

The other 1 grammars use Neovim names only in query files that transit does
not read:

| Tier | Grammar | Query files | Names and uses |
| --- | --- | --- | --- |
| 3 | just | ` + "`queries/folds.scm` | `#trim!` 1" + ` |

## What support would take
`

// neovimCandidates are the rows of docs/CANDIDATES.md for neovimScan.
var neovimCandidates = []candidate{
	{repo: "a/julia", set: "tier1", title: "julia", neovim: true},
	{repo: "a/just", set: "tier3", title: "just"},
	{repo: "a/zig", set: "tier3", title: "zig"},
}

// neovimScan returns a scan of three grammars.
func neovimScan() []neovimGrammar {
	return []neovimGrammar{
		{name: "zig", tier: "3", candidate: neovimCandidates[2]},
		{name: "just", tier: "3", candidate: neovimCandidates[1], files: map[string]map[string]int{
			"queries/folds.scm": {"#trim!": 1},
		}},
		{name: "julia", tier: "1", candidate: neovimCandidates[0], files: map[string]map[string]int{
			"queries/highlights.scm": {"#lua-match?": 2},
			"queries/indents.scm":    {"#lua-match?": 1, "#trim!": 1},
		}},
	}
}

// TestCompareNeovim makes sure that the comparison finds no difference in
// documents that match the scan, and one for each row, number or mark that is
// wrong.
func TestCompareNeovim(t *testing.T) {
	t.Parallel()
	justRow := "| 3 | just | `queries/folds.scm` | `#trim!` 1 |\n"
	tests := []struct {
		name     string
		old, new string // the change to neovimDoc
		mark     int    // the candidate whose mark changes, or -1
		want     []string
	}{
		{"match", "", "", -1, nil},
		{"wrong count", "`#lua-match?` 3", "`#lua-match?` 4", -1, []string{"support has the row"}},
		{"wrong file", "`queries/folds.scm`", "`queries/tags.scm`", -1, []string{"other grammars has the row"}},
		{"missing row", justRow, "", -1, []string{"other grammars has no row " + strings.TrimSpace(justRow)}},
		{"repeated row", justRow, justRow + justRow, -1, []string{"two rows for just"}},
		{"row of a grammar with no use", justRow, justRow + "| 3 | zig | `queries/folds.scm` | `#trim!` 1 |\n", -1, []string{"gives no such row"}},
		{"row of no grammar", justRow, justRow + "| 3 | zag | `queries/folds.scm` | `#trim!` 1 |\n", -1, []string{"names no grammar of the set"}},
		{"wrong total", "5 times", "6 times", -1, []string{"the text does not say"}},
		{"missing mark", "", "", 0, []string{"julia of a/julia has no mark [N]"}},
		{"wrong mark", "", "", 1, []string{"just of a/just has the mark [N]"}},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			t.Parallel()
			if !strings.Contains(neovimDoc, test.old) {
				t.Fatalf("neovimDoc does not hold %q", test.old)
			}
			doc := strings.Replace(neovimDoc, test.old, test.new, 1)
			candidates, scanned := slices.Clone(neovimCandidates), neovimScan()
			if test.mark >= 0 {
				c := &candidates[test.mark]
				c.neovim = !c.neovim
				for i := range scanned {
					if scanned[i].name == c.title {
						scanned[i].candidate = *c
					}
				}
			}
			got := compareNeovim(doc, candidates, scanned, true)
			if len(got) != len(test.want) {
				t.Fatalf("expected %d differences, got: %q", len(test.want), got)
			}
			for i, want := range test.want {
				if !strings.Contains(got[i], want) {
					t.Errorf("expected a difference with %q, got: %q", want, got[i])
				}
			}
		})
	}
}

// TestCompareNeovimOfAPart makes sure that a scan of some grammars reports
// nothing about the others, and that a scan of the whole set reports a
// candidate that it did not read.
func TestCompareNeovimOfAPart(t *testing.T) {
	t.Parallel()
	part := neovimScan()[2:]
	if got := compareNeovim(neovimDoc, neovimCandidates, part, false); len(got) != 0 {
		t.Errorf("expected no difference, got: %q", got)
	}
	got := compareNeovim(neovimDoc, neovimCandidates, part, true)
	if !slices.ContainsFunc(got, func(p string) bool { return strings.Contains(p, "a/zig") && strings.Contains(p, "did not read it") }) {
		t.Errorf("expected a difference for a/zig, which the scan did not read, got: %q", got)
	}
}

// TestDialectNames makes sure that the check reads the names of the dialect
// from the table of docs/NEOVIM.md.
func TestDialectNames(t *testing.T) {
	t.Parallel()
	want := map[string]bool{"#lua-match?": true, "#not-lua-match?": true, "#trim!": true}
	if got := dialectNames(neovimDoc); !maps.Equal(got, want) {
		t.Errorf("expected %v, got: %v", want, got)
	}
}

// TestNeovimTablesFailsOnAMissingGrammar makes sure that the check fails when
// the cache does not hold a grammar and the harness cannot fetch it. The
// repository is a folder that does not exist, so the test needs no network.
func TestNeovimTablesFailsOnAMissingGrammar(t *testing.T) {
	t.Parallel()
	root := t.TempDir()
	repo := filepath.ToSlash(filepath.Join(root, "none", "tree-sitter-julia"))
	writeFiles(t, root, map[string]string{
		"docs/NEOVIM.md":         neovimDoc,
		"docs/CANDIDATES.md":     "# Candidates\n",
		"grammars/grammars.json": `{"grammars": [{"name": "julia", "path": ".", "repository": "` + repo + `", "commit": "` + baseCommit + `"}]}`,
	})
	h := &harness{root: root, cache: filepath.Join(root, "cache"), jobs: 1, out: io.Discard}
	err := h.neovimTables(context.Background())
	if err == nil || !strings.Contains(err.Error(), "could not scan the query files of 1 repositories") {
		t.Errorf("expected an error for the missing repository, got: %v", err)
	}
}

// writeFiles writes files into a folder, from their paths and their texts.
func writeFiles(t *testing.T, dir string, files map[string]string) {
	t.Helper()
	for name, text := range files {
		p := filepath.Join(dir, filepath.FromSlash(name))
		if err := os.MkdirAll(filepath.Dir(p), 0o750); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(p, []byte(text), 0o600); err != nil {
			t.Fatal(err)
		}
	}
}
