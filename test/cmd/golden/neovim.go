package main

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"sync"
	"unicode"
)

// neovimSet is the name of the set that runs neovimTables.
const neovimSet = "neovim"

// knownPredicates holds the predicates and directives that are not of the
// Neovim dialect: the ones that the Rust binding evaluates or keeps as a
// property (D27), and the general predicates that docs/NEOVIM.md names below
// its table of names. The names of the Neovim dialect are in that table. The
// check fails on a name that is in neither place, so that a person sorts each
// new name.
var knownPredicates = map[string]bool{
	"#eq?": true, "#not-eq?": true, "#any-eq?": true, "#any-not-eq?": true,
	"#match?": true, "#not-match?": true, "#any-match?": true, "#any-not-match?": true,
	"#any-of?": true, "#not-any-of?": true,
	"#set!": true, "#is?": true, "#is-not?": true,
	"#strip!": true, "#select-adjacent!": true, "#set-adjacent!": true,
	"#set-language-from-grammar!": true,
}

// queryFolders are the folders of a grammar whose query files the scan reads.
var queryFolders = []string{"queries", "nvim-queries"}

// predicateName matches a name of a predicate or a directive in a cell of the
// table of names of docs/NEOVIM.md.
var predicateName = regexp.MustCompile("`(#[^`]+[?!])`")

// neovimGrammar is what the scan finds in the query files of one grammar.
type neovimGrammar struct {
	name string
	// tier is the number of the tier in docs/CANDIDATES.md, or the name of
	// the set for a grammar that is in no tier.
	tier string
	// candidate is the row of docs/CANDIDATES.md that holds the grammar.
	candidate candidate
	// files maps each query file that uses a Neovim name to the uses of each
	// name in it. A path is relative to the folder that holds the folder
	// queries.
	files map[string]map[string]int
}

// uses returns the number of uses of each Neovim name in all the files.
func (g *neovimGrammar) uses() map[string]int {
	total := map[string]int{}
	for _, names := range g.files {
		for n, c := range names {
			total[n] += c
		}
	}
	return total
}

// needsSupport reports whether a query file that transit reads uses a Neovim
// name.
func (g *neovimGrammar) needsSupport() bool {
	for f := range g.files {
		if transitReads(f) {
			return true
		}
	}
	return false
}

// row returns the cells of the grammar in a table of docs/NEOVIM.md.
func (g *neovimGrammar) row() []string {
	files := make([]string, 0, len(g.files))
	for f := range g.files {
		files = append(files, "`"+f+"`")
	}
	slices.Sort(files)
	total := g.uses()
	names := make([]string, 0, len(total))
	for n := range total {
		names = append(names, n)
	}
	slices.SortFunc(names, func(a, b string) int {
		return cmp.Or(cmp.Compare(total[b], total[a]), cmp.Compare(a, b))
	})
	for i, n := range names {
		names[i] = "`" + n + "` " + strconv.Itoa(total[n])
	}
	return []string{g.tier, g.name, strings.Join(files, ", "), strings.Join(names, ", ")}
}

// transitReads reports whether transit reads a query file: one of the four
// kinds of query that it uses, outside a folder that is only for Neovim.
func transitReads(file string) bool {
	switch path.Base(file) {
	case "highlights.scm", "injections.scm", "locals.scm", "tags.scm":
	default:
		return false
	}
	return !slices.ContainsFunc(strings.Split(path.Dir(file), "/"), func(dir string) bool {
		return dir == "neovim" || dir == "nvim-queries"
	})
}

// neovimTables compares the tables of docs/NEOVIM.md and the marks [N] of
// docs/CANDIDATES.md with the query files of the recorded grammars. It
// fetches each grammar that the cache does not hold at the commit of the
// record, and it fails when it cannot, so no grammar is left out without an
// error. It needs neither the upstream checkout nor the upstream tool, and it
// does not write the record. It leaves out the grammars that xo writes, which
// are in no table.
func (h *harness) neovimTables(ctx context.Context) error {
	var docs [2]string
	for i, name := range []string{"NEOVIM.md", "CANDIDATES.md"} {
		b, err := os.ReadFile(filepath.Join(h.root, "docs", name))
		if err != nil {
			return fmt.Errorf("reading docs/%s: %w", name, err)
		}
		docs[i] = string(b)
	}
	candidates, err := readCandidates(docs[1])
	if err != nil {
		return err
	}
	rec, err := h.readRecord()
	if err != nil {
		return err
	}
	byRepo := map[string][]grammar{}
	var repos []string
	for _, g := range rec.Grammars {
		if g.Repository == xoRepository {
			continue
		}
		// one row of docs/CANDIDATES.md can hold each grammar of a
		// repository, so the scan reads all of them or none
		byRepo[g.Repository] = append(byRepo[g.Repository], g)
		if (h.wanted(g.Name) || h.wanted(strings.TrimPrefix(g.Repository, "https://github.com/"))) && !slices.Contains(repos, g.Repository) {
			repos = append(repos, g.Repository)
		}
	}
	if len(repos) == 0 {
		return errors.New("finding the grammars to scan: no grammar of grammars/grammars.json matches")
	}
	h.logf("scanning the query files of %d repositories for the Neovim dialect\n", len(repos))
	names := dialectNames(docs[0])
	var mu sync.Mutex
	var scanned []neovimGrammar
	var failed []string
	err = parallel(ctx, h.jobs, repos, func(ctx context.Context, repo string) error {
		gs, err := h.neovimRepo(ctx, byRepo[repo], candidates, names)
		mu.Lock()
		defer mu.Unlock()
		if err != nil {
			// one repository that fails must not stop the run of the others
			h.logf("  %s: %v\n", repo, err)
			failed = append(failed, repo)
			return nil
		}
		scanned = append(scanned, gs...)
		return nil
	})
	if err != nil {
		return err
	}
	if len(failed) > 0 {
		slices.Sort(failed)
		return fmt.Errorf("the harness could not scan the query files of %d repositories: %s", len(failed), strings.Join(failed, ", "))
	}
	problems := compareNeovim(docs[0], candidates, scanned, h.only == nil)
	for _, p := range problems {
		h.logf("  %s\n", p)
	}
	if len(problems) > 0 {
		return fmt.Errorf("comparing docs/NEOVIM.md and docs/CANDIDATES.md with the query files gave %d differences", len(problems))
	}
	h.logf("the tables and the marks [N] match the query files of %d grammars\n", len(scanned))
	return nil
}

// neovimRepo scans the query files of the recorded grammars of one
// repository. It fails on a predicate or a directive that is neither in names
// nor in knownPredicates.
func (h *harness) neovimRepo(ctx context.Context, grammars []grammar, candidates []candidate, names map[string]bool) ([]neovimGrammar, error) {
	dir, err := h.checkout(ctx, grammars[0].Repository, grammars[0].Commit)
	if err != nil {
		return nil, err
	}
	var out []neovimGrammar
	for _, g := range grammars {
		c, err := candidateOf(g, candidates)
		if err != nil {
			return nil, err
		}
		folder := filepath.Join(dir, g.Path)
		if !isDir(folder) {
			return nil, fmt.Errorf("finding the folder of the grammar %s: %s is not a folder", g.Name, folder)
		}
		if !hasQueries(folder) {
			// the grammars of the repository share the query files in its
			// root, as those of tree-sitter-fsharp do
			folder = dir
		}
		files, err := scanQueries(folder, names)
		if err != nil {
			return nil, err
		}
		out = append(out, neovimGrammar{name: g.Name, tier: strings.TrimPrefix(c.set, "tier"), candidate: c, files: files})
	}
	return out, nil
}

// checkout returns the folder of a repository in the cache. It fetches the
// repository only when the cache does not hold it at the commit.
func (h *harness) checkout(ctx context.Context, repo, commit string) (string, error) {
	dir := filepath.Join(h.cache, "grammars", cacheName(repo))
	// without .git, git reads the repository of a folder above
	if _, err := os.Stat(filepath.Join(dir, ".git")); err == nil {
		head, err := command(ctx, dir, "git", "rev-parse", "HEAD")
		if err == nil && strings.TrimSpace(head) == commit {
			return dir, nil
		}
	}
	h.logf("  fetching %s\n", repo)
	dir, got, err := h.fetch(ctx, repo, commit)
	if err != nil {
		return "", err
	}
	if got != commit {
		return "", fmt.Errorf("fetching %s gave the commit %s, and the record names %s", repo, got, commit)
	}
	return dir, nil
}

// candidateOf returns the row of docs/CANDIDATES.md that holds a recorded
// grammar. A row that names no folder and no grammar holds every grammar of
// its repository that no other row names.
func candidateOf(g grammar, candidates []candidate) (candidate, error) {
	repo := strings.TrimPrefix(g.Repository, "https://github.com/")
	var whole *candidate
	for i, c := range candidates {
		switch {
		case c.repo != repo:
		case c.path == "" && c.name == "":
			whole = &candidates[i]
		case c.path == g.Path || c.name == g.Name:
			return c, nil
		}
	}
	if whole != nil {
		return *whole, nil
	}
	return candidate{}, fmt.Errorf("finding the grammar %s of %s in docs/CANDIDATES.md: no row names it", g.Name, repo)
}

// hasQueries reports whether a folder holds one of queryFolders.
func hasQueries(folder string) bool {
	return slices.ContainsFunc(queryFolders, func(q string) bool { return isDir(filepath.Join(folder, q)) })
}

// scanQueries scans each query file in queryFolders of the folder of a
// grammar, and returns the files that use a name of names, with the uses of
// each name.
func scanQueries(folder string, names map[string]bool) (map[string]map[string]int, error) {
	files := map[string]map[string]int{}
	for _, q := range queryFolders {
		root := filepath.Join(folder, q)
		err := filepath.WalkDir(root, func(p string, d fs.DirEntry, err error) error {
			if errors.Is(err, fs.ErrNotExist) && p == root {
				return nil
			}
			if err != nil {
				return err
			}
			if d.IsDir() || filepath.Ext(p) != ".scm" {
				return nil
			}
			b, err := os.ReadFile(p)
			if err != nil {
				return err
			}
			found, err := scanPredicates(string(b))
			if err != nil {
				return fmt.Errorf("scanning %s: %w", p, err)
			}
			rel, err := filepath.Rel(folder, p)
			if err != nil {
				return err
			}
			uses := map[string]int{}
			for _, n := range found {
				switch {
				case names[n]:
					uses[n]++
				case !knownPredicates[n]:
					return fmt.Errorf("scanning %s: %s is not a known name. If Neovim evaluates it, add it to the table of names in docs/NEOVIM.md. If not, add it to knownPredicates", p, n)
				}
			}
			if len(uses) > 0 {
				files[filepath.ToSlash(rel)] = uses
			}
			return nil
		})
		if err != nil {
			return nil, fmt.Errorf("reading the query files of %s: %w", folder, err)
		}
	}
	return files, nil
}

// scanPredicates returns the name of each predicate and directive of a query,
// with its "#", in order. It reads the tokens as the query parser of upstream
// does, in lib/src/query.c: a predicate starts with "(" and "#", or "(" and
// ".", and a string or a comment holds none.
func scanPredicates(src string) ([]string, error) {
	var names []string
	rs := []rune(src)
	open := false // the last token is "("
	for i := 0; i < len(rs); i++ {
		switch r := rs[i]; {
		case unicode.IsSpace(r):
			// a space does not end the "(" before it
		case r == ';':
			for i+1 < len(rs) && rs[i+1] != '\n' {
				i++
			}
		case r == '"':
			start := i
			for i++; i < len(rs) && rs[i] != '"'; i++ {
				if rs[i] == '\\' {
					i++
				}
			}
			if i >= len(rs) {
				return nil, fmt.Errorf("the string on line %d has no end", 1+strings.Count(string(rs[:start]), "\n"))
			}
			open = false
		case open && (r == '#' || r == '.'):
			open = false
			j := i + 1
			for j < len(rs) && isNameRune(rs[j]) {
				j++
			}
			if j > i+1 && j < len(rs) && (rs[j] == '?' || rs[j] == '!') {
				names = append(names, "#"+string(rs[i+1:j+1]))
				i = j
			}
		default:
			open = r == '('
		}
	}
	return names, nil
}

// isNameRune reports whether a rune can be in the name of a predicate, as
// stream_scan_identifier of upstream reads it.
func isNameRune(r rune) bool {
	return unicode.IsLetter(r) || unicode.IsDigit(r) || r == '_' || r == '-' || r == '.'
}

// dialectNames returns the names of the Neovim dialect, from the first column
// of the table of names in docs/NEOVIM.md.
func dialectNames(doc string) map[string]bool {
	names := map[string]bool{}
	for cells := range tableRows(section(doc, "## The names of the Neovim dialect")) {
		for _, m := range predicateName.FindAllStringSubmatch(cells[0], -1) {
			names[m[1]] = true
		}
	}
	return names
}

// compareNeovim compares the two tables of grammars and the counts of
// docs/NEOVIM.md, and the marks [N] of docs/CANDIDATES.md, with the scan, and
// returns one line for each difference. When the scan does not cover the
// whole set, it leaves out the counts and the rows of the other grammars.
func compareNeovim(doc string, candidates []candidate, scanned []neovimGrammar, whole bool) []string {
	slices.SortFunc(scanned, func(a, b neovimGrammar) int {
		return cmp.Or(cmp.Compare(a.tier, b.tier), cmp.Compare(a.name, b.name))
	})
	support := section(doc, "## The grammars that need Neovim support")
	// the first table holds the grammars that need support, and the second
	// one the others
	titles := []string{"the table of the grammars that need support", "the table of the other grammars"}
	rows := []map[string][]string{{}, {}}
	var problems []string
	table := -1
	for cells := range tableRows(support) {
		if cells[0] == "Tier" {
			table++
			continue
		}
		if table < 0 || table >= len(rows) || len(cells) != 4 {
			problems = append(problems, fmt.Sprintf("docs/NEOVIM.md: the row %s has no form that the harness knows", formatRow(cells)))
			continue
		}
		key := cells[0] + " " + cells[1]
		if rows[table][key] != nil {
			problems = append(problems, fmt.Sprintf("docs/NEOVIM.md: %s has two rows for %s of tier %s", titles[table], cells[1], cells[0]))
		}
		rows[table][key] = cells
	}

	marks := map[candidate]bool{}
	var counts struct{ grammars, uses, files, support int }
	for _, g := range scanned {
		marks[g.candidate] = marks[g.candidate] || g.needsSupport()
		want := -1
		if len(g.files) > 0 {
			want = 1
			counts.grammars++
			counts.files += len(g.files)
			for _, c := range g.uses() {
				counts.uses += c
			}
			if g.needsSupport() {
				want = 0
				counts.support++
			}
		}
		key := g.tier + " " + g.name
		for t := range rows {
			got := rows[t][key]
			delete(rows[t], key)
			switch {
			case t == want && got == nil:
				problems = append(problems, fmt.Sprintf("docs/NEOVIM.md: %s has no row %s", titles[t], formatRow(g.row())))
			case t == want && !slices.Equal(got, g.row()):
				problems = append(problems, fmt.Sprintf("docs/NEOVIM.md: %s has the row %s, and the scan gives %s", titles[t], formatRow(got), formatRow(g.row())))
			case t != want && got != nil:
				problems = append(problems, fmt.Sprintf("docs/NEOVIM.md: %s has the row %s, and the scan gives no such row", titles[t], formatRow(got)))
			}
		}
	}

	for _, c := range candidates {
		needs, ok := marks[c]
		switch {
		case !ok && whole:
			problems = append(problems, fmt.Sprintf("docs/CANDIDATES.md: %s %s has no entry in grammars/grammars.json, so the scan did not read it", c.repo, cmp.Or(c.path, c.name)))
		case ok && c.title != "" && needs && !c.neovim:
			problems = append(problems, fmt.Sprintf("docs/CANDIDATES.md: %s of %s has no mark [N], and a query file that transit reads uses a Neovim name", c.title, c.repo))
		case ok && c.neovim && !needs:
			problems = append(problems, fmt.Sprintf("docs/CANDIDATES.md: %s of %s has the mark [N], and no query file that transit reads uses a Neovim name", c.title, c.repo))
		}
	}
	if !whole {
		return problems
	}

	for t := range rows {
		var left []string
		for _, cells := range rows[t] {
			left = append(left, fmt.Sprintf("docs/NEOVIM.md: %s has the row %s, which names no grammar of the set", titles[t], formatRow(cells)))
		}
		slices.Sort(left)
		problems = append(problems, left...)
	}
	prose := strings.Join(strings.Fields(support), " ")
	for _, want := range []string{
		fmt.Sprintf("%d grammars use a Neovim predicate or directive, %d times in %d files. %d of them use one in a query file that transit reads",
			counts.grammars, counts.uses, counts.files, counts.support),
		fmt.Sprintf("These %d grammars need Neovim support", counts.support),
		fmt.Sprintf("The other %d grammars use Neovim names only in query files that transit does not read", counts.grammars-counts.support),
	} {
		if !strings.Contains(prose, want) {
			problems = append(problems, fmt.Sprintf("docs/NEOVIM.md: the text does not say %q, which the scan gives", want))
		}
	}
	return problems
}

// formatRow writes the cells of a table row as Markdown.
func formatRow(cells []string) string {
	return "| " + strings.Join(cells, " | ") + " |"
}
