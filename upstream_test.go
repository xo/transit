package transit_test

import (
	"bufio"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"testing"
)

// update tells TestTheLedgerIsComplete to add the upstream commits that the
// ledger does not hold yet:
//
//	go test -run TestTheLedgerIsComplete -update .
var update = flag.Bool("update", false, "add new upstream commits to docs/upstream/ledger.tsv")

// baseCommit is the upstream commit that phases 1 to 5 port (D30).
const baseCommit = "dcdc8cc55e5dfedfc858080835f153999a29ec40"

// ledgerPath is the ledger of upstream commits (D30).
var ledgerPath = filepath.Join("docs", "upstream", "ledger.tsv")

// ledgerHeader is the first line of the ledger.
const ledgerHeader = "upstream\tdate\tstatus\ttransit\tnote"

// The statuses of a line of the ledger, as docs/UPSTREAM.md says.
const (
	statusPorted        = "ported"
	statusNotApplicable = "not-applicable"
	statusPending       = "pending"
)

// ledgerLine is one line of the ledger.
type ledgerLine struct {
	upstream string
	date     string
	status   string
	transit  string
	note     string
}

// TestTheLedgerIsComplete holds D30. The ledger has one line for each upstream
// commit after the base commit, in order, with no gap and no line twice. The
// commit in upstream.txt has a line, so the ledger reaches the commit that
// transit matches (D116).
//
// The test reads the history of upstream from the checkout in tree-sitter/
// (D4). CI has no checkout, so there it tests only the form of the ledger and
// the line of upstream.txt.
func TestTheLedgerIsComplete(t *testing.T) {
	lines := readLedger(t)
	if !strings.Contains(read(t, filepath.Join("docs", "UPSTREAM.md")), baseCommit) {
		t.Errorf("docs/UPSTREAM.md does not name the base commit %s", baseCommit)
	}
	ported := portedCommit(t)
	if ported != baseCommit && !slices.ContainsFunc(lines, func(l ledgerLine) bool { return l.upstream == ported }) {
		t.Errorf("%s has no line for %s, the commit in upstream.txt", ledgerPath, ported)
	}
	if _, err := os.Stat(filepath.Join("tree-sitter", ".git")); err != nil {
		t.Skip("tree-sitter/ is not a checkout, so the history of upstream is not here to compare")
	}
	commits := upstreamCommits(t)
	for i, l := range lines {
		switch {
		case i >= len(commits):
			t.Fatalf("%s: line %d names %s, which is not in the history of upstream after %s. "+
				"Fetch upstream in tree-sitter/ and run the test again", ledgerPath, i+2, l.upstream, baseCommit[:7])
		case l.upstream != commits[i].hash:
			t.Fatalf("%s: line %d names %s, and upstream commit %d after %s is %s. "+
				"The ledger follows the order of upstream, with no gap", ledgerPath, i+2, l.upstream, i+1, baseCommit[:7], commits[i].hash)
		case l.date != commits[i].date:
			t.Errorf("%s: line %d dates %s at %s, and upstream dates it at %s", ledgerPath, i+2, l.upstream[:7], l.date, commits[i].date)
		}
	}
	missing := commits[min(len(lines), len(commits)):]
	if len(missing) == 0 {
		return
	}
	if !*update {
		t.Fatalf("%s lacks %d upstream commits, from %s. Add them with:\n"+
			"\tgo test -run TestTheLedgerIsComplete -update .\n"+
			"Then read each line that says \"pending\" and \"review\", as docs/UPSTREAM.md says",
			ledgerPath, len(missing), missing[0].hash[:7])
	}
	f, err := os.OpenFile(ledgerPath, os.O_APPEND|os.O_WRONLY, 0o644)
	if err != nil {
		t.Fatal(err)
	}
	for _, c := range missing {
		status, note := sortCommit(c.paths)
		if _, err := fmt.Fprintf(f, "%s\t%s\t%s\t\t%s\n", c.hash, c.date, status, note); err != nil {
			t.Fatal(err)
		}
	}
	// a write that fails can report only on close
	if err := f.Close(); err != nil {
		t.Fatalf("writing %s: %v", ledgerPath, err)
	}
	t.Logf("added %d upstream commits to %s", len(missing), ledgerPath)
}

// readLedger reads the ledger and makes sure of its form.
func readLedger(t *testing.T) []ledgerLine {
	t.Helper()
	hash := regexp.MustCompile(`^[0-9a-f]{40}$`)
	date := regexp.MustCompile(`^\d{4}-\d{2}-\d{2}$`)
	var lines []ledgerLine
	seen := map[string]bool{}
	s := bufio.NewScanner(strings.NewReader(read(t, ledgerPath)))
	for n := 1; s.Scan(); n++ {
		if n == 1 {
			if s.Text() != ledgerHeader {
				t.Fatalf("%s: the first line is %q, and it must be %q", ledgerPath, s.Text(), ledgerHeader)
			}
			continue
		}
		cols := strings.Split(s.Text(), "\t")
		if len(cols) != 5 {
			t.Errorf("%s: line %d has %d columns, and it must have 5, separated by a tab", ledgerPath, n, len(cols))
			continue
		}
		l := ledgerLine{upstream: cols[0], date: cols[1], status: cols[2], transit: cols[3], note: cols[4]}
		switch {
		case !hash.MatchString(l.upstream):
			t.Errorf("%s: line %d: %q is not a full commit hash", ledgerPath, n, l.upstream)
		case seen[l.upstream]:
			t.Errorf("%s: line %d: %s is in the ledger twice", ledgerPath, n, l.upstream)
		case !date.MatchString(l.date):
			t.Errorf("%s: line %d: %q is not a date in the form YYYY-MM-DD", ledgerPath, n, l.date)
		case !slices.Contains([]string{statusPorted, statusNotApplicable, statusPending}, l.status):
			t.Errorf("%s: line %d: the status %q is not ported, not-applicable or pending", ledgerPath, n, l.status)
		// the transit column of a ported line is empty until the maintainers
		// commit the port, as "The ledger" in docs/UPSTREAM.md says, because a
		// commit cannot hold its own hash
		case l.status == statusPorted && l.note == "":
			t.Errorf("%s: line %d: %s is ported, and it gives no subject in the note", ledgerPath, n, l.upstream[:7])
		case l.status != statusPorted && l.note == "":
			t.Errorf("%s: line %d: %s is %s, and it gives no reason in the note", ledgerPath, n, l.upstream[:7], l.status)
		}
		seen[l.upstream] = true
		lines = append(lines, l)
	}
	if err := s.Err(); err != nil {
		t.Fatal(err)
	}
	return lines
}

// upstreamCommit is one commit of upstream and the paths that it changes.
type upstreamCommit struct {
	hash  string
	date  string
	paths []string
}

// upstreamCommits returns the commits of upstream after the base commit,
// oldest first, from the checkout in tree-sitter/. The history of upstream has
// no merges, so the order is the order of the commits.
func upstreamCommits(t *testing.T) []upstreamCommit {
	t.Helper()
	ref := "origin/master"
	if err := exec.CommandContext(t.Context(), "git", "-C", "tree-sitter", "rev-parse", "--verify", "-q", ref).Run(); err != nil {
		ref = "HEAD"
	}
	out, err := exec.CommandContext(t.Context(), "git", "-C", "tree-sitter", "log", "--reverse", "--no-merges",
		"--format=%x00%H%x09%cs", "--name-only", baseCommit+".."+ref).Output()
	if err != nil {
		t.Fatalf("reading the history of upstream in tree-sitter/: %v", err)
	}
	var commits []upstreamCommit
	for _, rec := range strings.Split(string(out), "\x00")[1:] {
		head, rest, _ := strings.Cut(rec, "\n")
		hash, date, _ := strings.Cut(head, "\t")
		c := upstreamCommit{hash: hash, date: date}
		for p := range strings.SplitSeq(rest, "\n") {
			if p = strings.TrimSpace(p); p != "" {
				c.paths = append(c.paths, p)
			}
		}
		commits = append(commits, c)
	}
	return commits
}

// The rules of docs/UPSTREAM.md, under "Where each upstream path goes". A
// commit takes the strongest rule of its paths.
const (
	ruleNotApplicable = iota
	ruleReview
	rulePort
)

// pathRule is one row of the table in docs/UPSTREAM.md. A pattern is a glob of
// the package path, where * matches within one folder, or a folder that ends
// in a slash, which matches everything under it.
type pathRule struct {
	pattern string
	rule    int
}

// pathRules holds the table of docs/UPSTREAM.md, in order. The first rule that
// matches a path wins. TestThePathRulesFollowUpstreamMD makes sure that each
// pattern is in that table.
var pathRules = []pathRule{
	{"lib/src/wasm_store.*", ruleNotApplicable},
	{"lib/src/wasm-stdlib/", ruleNotApplicable},
	{"lib/src/unicode/", ruleReview},
	{"lib/src/portable/", ruleReview},
	{"lib/src/*.c", rulePort},
	{"lib/src/*.h", rulePort},
	{"lib/include/tree_sitter/api.h", rulePort},
	{"crates/generate/src/dsl.js", ruleReview},
	{"crates/generate/src/quickjs.rs", ruleReview},
	{"crates/generate/src/", rulePort},
	{"crates/highlight/", ruleReview},
	{"crates/tags/", ruleNotApplicable},
	{"crates/cli/src/tests/", ruleReview},
	{"crates/cli/src/test.rs", rulePort},
	{"crates/cli/src/parse.rs", rulePort},
	{"crates/cli/src/query.rs", rulePort},
	{"crates/cli/", ruleNotApplicable},
	{"test/fixtures/test_grammars/", rulePort},
	{"test/fixtures/fixtures.json", rulePort},
	{"test/fixtures/error_corpus/", rulePort},
	{"test/fixtures/template_corpus/", rulePort},
	{"test/fixtures/rust_wasm_web/", ruleNotApplicable},
	{"lib/binding_rust/", ruleReview},
	{"docs/", ruleReview},
	{"lib/binding_web/", ruleNotApplicable},
	{"crates/loader/", ruleNotApplicable},
	{"crates/xtask/", ruleNotApplicable},
	{"crates/config/", ruleNotApplicable},
	{"crates/language/", ruleNotApplicable},
	{".github/", ruleNotApplicable},
	{"Cargo.toml", ruleReview},
	{"Cargo.lock", ruleReview},
	{"Cargo.*", ruleNotApplicable},
	{"flake.*", ruleNotApplicable},
	{"build.zig*", ruleNotApplicable},
	{"CMakeLists.txt", ruleNotApplicable},
	{"Makefile", ruleNotApplicable},
}

// ruleForPath returns the rule of one upstream path. A file in the root of
// upstream that no row names is not applicable, and any other path is
// reviewed, as the last two rows of the table say.
func ruleForPath(p string) int {
	for _, r := range pathRules {
		if strings.HasSuffix(r.pattern, "/") {
			if strings.HasPrefix(p, r.pattern) {
				return r.rule
			}
			continue
		}
		if ok, _ := path.Match(r.pattern, p); ok {
			return r.rule
		}
	}
	if !strings.Contains(p, "/") {
		return ruleNotApplicable
	}
	return ruleReview
}

// sortCommit gives the status and the note of a new line of the ledger, from
// the paths that the commit changes.
func sortCommit(paths []string) (string, string) {
	rule := ruleNotApplicable
	var named []string
	for _, p := range paths {
		r := ruleForPath(p)
		switch {
		case r > rule:
			rule, named = r, []string{p}
		case r == rule && len(named) < 3:
			named = append(named, p)
		}
	}
	list := strings.Join(named, ", ")
	switch rule {
	case rulePort:
		return statusPending, "port in phase 6: " + list
	case ruleReview:
		return statusPending, "review: " + list
	}
	if list == "" {
		return statusNotApplicable, "changes no file"
	}
	return statusNotApplicable, "changes only paths that transit does not port: " + list
}

// TestThePathRulesFollowUpstreamMD makes sure that each pattern of pathRules is
// in the table of docs/UPSTREAM.md, so that the ledger sorts commits by the
// rules that the document states.
func TestThePathRulesFollowUpstreamMD(t *testing.T) {
	t.Parallel()
	doc := read(t, filepath.Join("docs", "UPSTREAM.md"))
	_, table, ok := strings.Cut(doc, "## Where each upstream path goes")
	if !ok {
		t.Fatal("docs/UPSTREAM.md has no section called Where each upstream path goes")
	}
	for _, r := range pathRules {
		if !strings.Contains(table, strings.TrimSuffix(r.pattern, "/")) {
			t.Errorf("pathRules holds %q, and the table in docs/UPSTREAM.md does not name it", r.pattern)
		}
	}
	for _, c := range []struct {
		path string
		want int
	}{
		{"lib/src/parser.c", rulePort},
		{"lib/src/wasm_store.c", ruleNotApplicable},
		{"lib/src/unicode/utf8.h", ruleReview},
		{"crates/generate/src/render.rs", rulePort},
		{"crates/generate/src/build_tables/item.rs", rulePort},
		{"crates/generate/src/dsl.js", ruleReview},
		{"crates/cli/src/query.rs", rulePort},
		{"crates/cli/src/main.rs", ruleNotApplicable},
		{"crates/cli/src/tests/node_test.rs", ruleReview},
		{"README.md", ruleNotApplicable},
		{"Cargo.lock", ruleReview},
		{"test/fixtures/rust_wasm_web/Cargo.lock", ruleNotApplicable},
		{"somewhere/new.c", ruleReview},
	} {
		if got := ruleForPath(c.path); got != c.want {
			t.Errorf("ruleForPath(%q) = %d, expected %d", c.path, got, c.want)
		}
	}
}

// portedCommit returns the upstream commit that transit ports: the commit in
// upstream.txt, or the base commit while upstream.txt does not exist (D116).
func portedCommit(t *testing.T) string {
	t.Helper()
	b, err := os.ReadFile("upstream.txt")
	if errors.Is(err, os.ErrNotExist) {
		return baseCommit
	}
	if err != nil {
		t.Fatal(err)
	}
	c := strings.TrimSpace(string(b))
	if !regexp.MustCompile(`^[0-9a-f]{40}$`).MatchString(c) {
		t.Fatalf("upstream.txt holds %q, which is not a full commit hash", c)
	}
	return c
}

// TestTheGoldenFilesNameTheBaseCommit makes sure that the golden files come
// from the upstream commit that transit ports (D30, D40), and that the record
// of the grammars has the form that docs/GRAMMAR.md gives. The commit that
// transit ports is in upstream.txt, or it is the base commit while
// upstream.txt does not exist (D116).
func TestTheGoldenFilesNameTheBaseCommit(t *testing.T) {
	t.Parallel()
	want := portedCommit(t)
	var testdata struct {
		Upstream string `json:"upstream"`
	}
	if err := json.Unmarshal([]byte(read(t, filepath.Join("generate", "testdata", "upstream.json"))), &testdata); err != nil {
		t.Fatalf("decoding generate/testdata/upstream.json: %v", err)
	}
	if testdata.Upstream != want {
		t.Errorf("generate/testdata/upstream.json names %s, and transit ports %s", testdata.Upstream, want)
	}
	var rec struct {
		Upstream string `json:"upstream"`
		Grammars []struct {
			Name       string `json:"name"`
			Repository string `json:"repository"`
			Commit     string `json:"commit"`
			Path       string `json:"path"`
			Status     string `json:"status"`
			Golden     map[string]struct {
				ParserC   string `json:"parser_c"`
				NodeTypes string `json:"node_types"`
				Error     string `json:"error"`
			} `json:"golden"`
		} `json:"grammars"`
	}
	if err := json.Unmarshal([]byte(read(t, filepath.Join("grammars", "grammars.json"))), &rec); err != nil {
		t.Fatalf("decoding grammars/grammars.json: %v", err)
	}
	if rec.Upstream != want {
		t.Errorf("grammars/grammars.json names %s, and transit ports %s", rec.Upstream, want)
	}
	commit := regexp.MustCompile(`^[0-9a-f]{40}$`)
	hash := regexp.MustCompile(`^[0-9a-f]{64}$`)
	seen := map[string]bool{}
	for _, g := range rec.Grammars {
		key := g.Repository + " " + g.Path
		switch {
		case seen[key]:
			t.Errorf("grammars/grammars.json holds %s twice", key)
		case g.Repository == "https://github.com/xo/transit" && g.Commit != "":
			// a grammar that xo writes is in this repository (D42)
			t.Errorf("%s: a grammar of this repository names the commit %q", g.Name, g.Commit)
		case g.Repository != "https://github.com/xo/transit" && !commit.MatchString(g.Commit):
			t.Errorf("%s: %q is not a full commit hash (D51)", g.Name, g.Commit)
		case g.Status != "available" && g.Status != "unavailable":
			t.Errorf("%s: the status %q is not available or unavailable (D51)", g.Name, g.Status)
		}
		seen[key] = true
		for _, abi := range []string{"abi14", "abi15"} {
			v, ok := g.Golden[abi]
			switch {
			case !ok:
				t.Errorf("%s has no golden files at %s (D19)", g.Name, abi)
			case v.Error == "" && (!hash.MatchString(v.ParserC) || !hash.MatchString(v.NodeTypes)):
				t.Errorf("%s at %s has no SHA-256 of parser.c and node-types.json (D40)", g.Name, abi)
			}
		}
	}
}

// notPortFolders are the folders whose code ports no upstream file, so
// TestEveryPortedFunctionNamesItsSource does not read them. cmd/ holds one
// ported file, which portedCommand names. The tests in test/ are not
// functions of transit.
var notPortFolders = []string{"_example", "cmd", "fence", "samples", "styles", "test"}

// portedCommand is the file of the command transit that ports upstream code
// (D41, D149).
const portedCommand = "cmd/transit/generate.go"

// portsNoFile matches the sentence of a file that ports no upstream file
// (D28), and portsNothing matches the sentence of a function that ports
// nothing in a file that does.
var (
	portsNoFile  = regexp.MustCompile(`\bports? no upstream file\b`)
	portsNothing = regexp.MustCompile(`\bports nothing of upstream\b`)
)

// goMethods are the methods that a Go form of D24 needs and that C and Rust
// do not have: the String method of a typed constant, and the methods of an
// error.
var goMethods = map[string]bool{"String": true, "Error": true, "Unwrap": true}

// upstreamForms match the text after "advance is", when it names upstream
// code, in the forms that docs/UPSTREAM.md gives. sameName matches one more
// form, a name that is also the Go name.
var upstreamForms = []*regexp.Regexp{
	// a C name or a Rust path, such as ts_parser__advance or BitVec::len
	regexp.MustCompile(`^[A-Za-z][A-Za-z0-9]*_[A-Za-z0-9_]+\b`),
	regexp.MustCompile(`^[A-Za-z<][^ ]*::[A-Za-z]`),
	// a name of one word, such as class
	regexp.MustCompile(`^[A-Za-z]+\.( |$)`),
	// a function of a file or of the C library, such as apply in
	// flatten_grammar.rs
	regexp.MustCompile(`^[a-z_]+ (in [a-z_/]+\.rs|of the C library)\b`),
	// a Rust trait of a type, such as the Ord of BitVec
	regexp.MustCompile(`^the (derived )?(Clone|Debug|Display|Extend|From(<[^ ]+>)?|FromIterator|Hash|Ord|PartialEq|Serialize)( and the (Eq|PartialEq))? of [^ ]`),
	// a macro, an expression, or a part of a function
	regexp.MustCompile("^(the macro [A-Za-z_]+|(the expression )?`[^`]+`)"),
	regexp.MustCompile(`^the (assert!|closure|code|part|tuple) (of|that) [^ ]`),
}

// sameName matches the start of a text such as "advance.", "the
// should_split of LexStateSplit" or "the Visitor::finish of TranslatorI",
// and gives the name.
var sameName = regexp.MustCompile(`^(?:the (?:default )?)?(?:[A-Za-z]+::)?([A-Za-z0-9_]+)(?:[.,]| of | in )`)

// upstreamPath matches a C name or a Rust path in the text after "Symbols
// calls", which a function that has no upstream function of its own uses.
var upstreamPath = regexp.MustCompile(`^[A-Za-z][A-Za-z0-9]*(_|::)[A-Za-z0-9_]+`)

// namesUpstream reports whether the doc comment of the function name says
// which upstream code it ports. "advance is ts_parser__advance." and "It stands
// in for the Hash of BitVec." do so.
func namesUpstream(name, doc string) bool {
	fold := func(s string) string { return strings.ToLower(strings.ReplaceAll(s, "_", "")) }
	subject := regexp.MustCompile(`(?:\b` + regexp.QuoteMeta(name) + `|(?:^|[.:] )It) (is|stands in for|calls|runs) `)
	for _, m := range subject.FindAllStringSubmatchIndex(doc, -1) {
		verb, rest := doc[m[2]:m[3]], doc[m[1]:]
		if verb == "calls" || verb == "runs" {
			if upstreamPath.MatchString(rest) {
				return true
			}
			continue
		}
		if slices.ContainsFunc(upstreamForms, func(re *regexp.Regexp) bool { return re.MatchString(rest) }) {
			return true
		}
		if s := sameName.FindStringSubmatch(rest); s != nil && fold(s[1]) == fold(name) {
			return true
		}
	}
	return false
}

// TestEveryPortedFunctionNamesItsSource makes sure that the doc comment of
// each ported function names its C function or its Rust function, as
// docs/UPSTREAM.md says (D24). A function that ports nothing says so, and so
// does a file that ports no upstream file.
func TestEveryPortedFunctionNamesItsSource(t *testing.T) {
	t.Parallel()
	var named int
	for _, path := range repoFiles(t, ".go") {
		slash := filepath.ToSlash(path)
		top, _, _ := strings.Cut(slash, "/")
		switch {
		case strings.HasSuffix(slash, "_test.go"), strings.Contains(slash, "/testdata/"),
			slash != portedCommand && slices.Contains(notPortFolders, top):
			continue
		}
		src := read(t, path)
		if strings.HasPrefix(src, "// Code generated ") {
			continue
		}
		fset := token.NewFileSet()
		f, err := parser.ParseFile(fset, path, src, parser.ParseComments|parser.SkipObjectResolution)
		if err != nil {
			t.Errorf("parsing %s: %v", path, err)
			continue
		}
		if slices.ContainsFunc(f.Comments, func(c *ast.CommentGroup) bool { return portsNoFile.MatchString(oneLine(c)) }) {
			continue
		}
		for _, d := range f.Decls {
			fn, ok := d.(*ast.FuncDecl)
			if !ok {
				continue
			}
			doc := oneLine(fn.Doc)
			switch {
			case namesUpstream(fn.Name.Name, doc):
				named++
			case portsNothing.MatchString(doc),
				fn.Recv != nil && goMethods[fn.Name.Name],
				isMarker(fn):
			default:
				t.Errorf("%s: the doc comment of %s does not name the C function or the Rust function that it ports. "+
					"Write \"%s is <upstream name>.\", or \"It ports nothing of upstream.\" when it ports nothing, as docs/UPSTREAM.md says",
					fset.Position(fn.Pos()), funcName(fn), fn.Name.Name)
			}
		}
	}
	if named == 0 {
		t.Error("no function names an upstream function, so this guards nothing")
	}
}

// oneLine returns the text of a comment with each run of white space as one
// space, so that a sentence that spans lines matches.
func oneLine(c *ast.CommentGroup) string {
	return strings.Join(strings.Fields(c.Text()), " ")
}

// isMarker reports whether a function is a method that only marks a type as
// a variant of an interface, such as isAst. Its name starts with "is", and it
// has no parameter, no result and no code. A Rust enum with data becomes such
// an interface.
func isMarker(fn *ast.FuncDecl) bool {
	return fn.Recv != nil && strings.HasPrefix(fn.Name.Name, "is") && fn.Type.Params.NumFields() == 0 &&
		fn.Type.Results.NumFields() == 0 && fn.Body != nil && len(fn.Body.List) == 0
}

// funcName returns the name of a function, with the type of its receiver
// before it, such as Parser.advance.
func funcName(fn *ast.FuncDecl) string {
	if fn.Recv == nil {
		return fn.Name.Name
	}
	typ := fn.Recv.List[0].Type
	for {
		switch x := typ.(type) {
		case *ast.StarExpr:
			typ = x.X
		case *ast.IndexExpr:
			typ = x.X
		case *ast.IndexListExpr:
			typ = x.X
		case *ast.Ident:
			return x.Name + "." + fn.Name.Name
		default:
			return fn.Name.Name
		}
	}
}
