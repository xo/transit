package main

import (
	"bytes"
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// TestMain points the config file of the command at a file that does not
// exist, so that the config of the user does not change the tests.
func TestMain(m *testing.M) {
	dir, err := os.MkdirTemp("", "transit-config-")
	if err != nil {
		panic(err)
	}
	configPath = func() string { return filepath.Join(dir, "config.yaml") }
	code := m.Run()
	_ = os.RemoveAll(dir)
	os.Exit(code)
}

// TestConfig makes sure that config.yaml gives the defaults of the flags,
// and that the command line wins over it. It is not parallel, because it
// changes configPath.
func TestConfig(t *testing.T) {
	path := filepath.Join(t.TempDir(), "config.yaml")
	config := "style: github\nline-numbers: true\ncolor: always\ncolor-depth: \"256\"\npreview:\n  styles: [dracula, vesper]\n"
	if err := os.WriteFile(path, []byte(config), 0o600); err != nil {
		t.Fatal(err)
	}
	old := configPath
	configPath = func() string { return path }
	defer func() { configPath = old }()

	code, out, errs := runIO([]string{"-l", "go"}, "package main\n")
	if code != 0 || !strings.Contains(out, "\x1b[38;5;") || !strings.HasPrefix(stripEscapes(out), "1 package main") {
		t.Errorf("config: code %d, %q, %q", code, out, errs)
	}
	code, out, _ = runIO([]string{"-l", "go", "--color", "never", "-s", "onedark"}, "package main\n")
	if code != 0 || out != "1 package main\n" {
		t.Errorf("the command line over the config: code %d, %q", code, out)
	}
	code, out, _ = runIO([]string{"preview", "--color", "never", "json"}, "")
	if code != 0 || !strings.Contains(out, "json in dracula") || !strings.Contains(out, "json in vesper") {
		t.Errorf("the config of preview: code %d, %q", code, out)
	}

	// --config and $TRANSIT_CONFIG name another file, which must exist
	other := filepath.Join(t.TempDir(), "other.yaml")
	if err := os.WriteFile(other, []byte("line-numbers: false\ncolor: never\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	if code, out, errs := runIO([]string{"-l", "go", "--config", other}, "x\n"); code != 0 || out != "x\n" {
		t.Errorf("--config: code %d, %q, %q", code, out, errs)
	}
	t.Setenv("TRANSIT_CONFIG", other)
	if code, out, errs := runIO([]string{"-l", "go"}, "x\n"); code != 0 || out != "x\n" {
		t.Errorf("$TRANSIT_CONFIG: code %d, %q, %q", code, out, errs)
	}
	t.Setenv("TRANSIT_CONFIG", "")
	if code, _, errs := runIO([]string{"-l", "go", "--config", other + ".missing"}, "x\n"); code != 1 || !strings.Contains(errs, "not found") {
		t.Errorf("a missing --config: code %d, %q", code, errs)
	}

	// config.yml when config.yaml does not exist
	dir := t.TempDir()
	if got := configIn(dir); got != filepath.Join(dir, "config.yaml") {
		t.Errorf("configIn of an empty folder = %q", got)
	}
	if err := os.WriteFile(filepath.Join(dir, "config.yml"), nil, 0o600); err != nil {
		t.Fatal(err)
	}
	if got := configIn(dir); got != filepath.Join(dir, "config.yml") {
		t.Errorf("configIn with config.yml = %q", got)
	}

	// a config file that does not read is an error
	if err := os.WriteFile(path, []byte("style: [\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	if code, _, errs := runIO([]string{"-l", "go"}, ""); code != 1 || errs == "" {
		t.Errorf("a bad config: code %d, %q", code, errs)
	}
}

// runIO runs the command with its arguments and a standard input, and
// returns the exit code, the standard output and the standard error.
func runIO(args []string, stdin string) (int, string, string) {
	var stdout, stderr bytes.Buffer
	code := run(context.Background(), args, strings.NewReader(stdin), &stdout, &stderr)
	return code, stdout.String(), stderr.String()
}

// TestHighlight makes sure of the output of the command for a file and for
// the standard input.
func TestHighlight(t *testing.T) {
	t.Parallel()
	file := filepath.Join(t.TempDir(), "main.go")
	src := "package main\n\n// main says hello.\nfunc main() {\n\tprintln(\"hello\")\n}\n"
	if err := os.WriteFile(file, []byte(src), 0o600); err != nil {
		t.Fatal(err)
	}

	// a pipe gets no colors
	code, out, errs := runIO([]string{file}, "")
	if code != 0 || out != src {
		t.Errorf("without colors: code %d, %q, %q", code, out, errs)
	}

	// --color always writes the escapes of the style
	code, out, errs = runIO([]string{"--color", "always", "--color-depth", "truecolor", "-s", "monokai", file}, "")
	if code != 0 || !strings.Contains(out, "\x1b[38;2;") || stripEscapes(out) != src {
		t.Errorf("with colors: code %d, %q, %q", code, out, errs)
	}
	for _, depth := range []string{"256", "16"} {
		code, out, _ = runIO([]string{"--color", "always", "--color-depth", depth, file}, "")
		if code != 0 || strings.Contains(out, ";2;") || stripEscapes(out) != src {
			t.Errorf("with %s colors: code %d, %q", depth, code, out)
		}
	}

	// the standard input takes its language from --filename or --lang
	for _, args := range [][]string{{"--filename", "x.go"}, {"-l", "golang"}, {"-l", "go", "-"}} {
		code, out, errs = runIO(append([]string{"--color", "always"}, args...), src)
		if code != 0 || !strings.Contains(out, "\x1b[") || stripEscapes(out) != src {
			t.Errorf("%q: code %d, %q, %q", args, code, out, errs)
		}
	}

	// a text of a language that the command does not have is plain
	code, out, _ = runIO([]string{"--color", "always", "--filename", "notes.txt"}, "a \x1b[31m note\n")
	if code != 0 || out != "a ^[[31m note\n" {
		t.Errorf("plain text: code %d, %q", code, out)
	}

	// line numbers and the background
	code, out, _ = runIO([]string{"-n", "-b", "--color", "always", file}, "")
	if code != 0 || !strings.Contains(stripEscapes(out), "1 package main\n") || !strings.Contains(out, "\x1b[K") {
		t.Errorf("line numbers: code %d, %q", code, out)
	}

	// with the background, a tab becomes spaces that the background covers
	code, out, _ = runIO([]string{"-b", "--color", "always", "-l", "go"}, "\tx\n")
	if code != 0 || strings.Contains(out, "\t") || !strings.HasPrefix(stripEscapes(out), "        x") {
		t.Errorf("tabs with the background: code %d, %q", code, out)
	}

	// HTML
	code, out, _ = runIO([]string{"-f", "html", "-n", file}, "")
	if code != 0 || !strings.HasPrefix(out, "<!DOCTYPE html>") || !strings.Contains(out, `<span style="color: #`) || !strings.Contains(out, "&#34;hello&#34;") {
		t.Errorf("HTML: code %d, %q", code, out)
	}
}

// TestErrors makes sure of the errors of the command.
func TestErrors(t *testing.T) {
	t.Parallel()
	for _, test := range []struct {
		args []string
		text string
	}{
		{[]string{"-l", "no-such-language", "-"}, `the language "no-such-language" does not exist`},
		{[]string{"-s", "no-such-style", "-"}, `the style "no-such-style" does not exist`},
		{[]string{"-s", "missing/style.json", "-"}, "reading the style file"},
		{[]string{"-f", "pdf", "-"}, "pdf"},
		{[]string{"missing.go"}, "reading missing.go"},
		{[]string{"preview", "no-such-language"}, `the language "no-such-language" does not exist`},
		{[]string{"languages", "x"}, "arg"},
	} {
		code, _, errs := runIO(test.args, "")
		if code != 1 || !strings.Contains(errs, test.text) {
			t.Errorf("%q: expected code 1 and %q, got code %d and %q", test.args, test.text, code, errs)
		}
	}
}

// TestPreview makes sure that preview highlights the samples, in one style
// or in each style.
func TestPreview(t *testing.T) {
	t.Parallel()
	code, out, errs := runIO([]string{"preview", "--color", "always", "go", "py"}, "")
	if code != 0 || !strings.Contains(out, "go in onedark") || !strings.Contains(out, "python in onedark") || !strings.Contains(out, "\x1b[") {
		t.Errorf("preview: code %d, %q", code, errs)
	}
	code, out, errs = runIO([]string{"preview", "--all-styles", "json"}, "")
	if code != 0 || !strings.Contains(out, "json in dracula") || !strings.Contains(out, "json in vesper") {
		t.Errorf("preview --all-styles: code %d, %q", code, errs)
	}
	code, out, errs = runIO([]string{"preview", "-f", "html"}, "")
	if code != 0 || strings.Count(out, "<h2>") != len(languages) {
		t.Errorf("preview -f html: code %d, %d sections, %q", code, strings.Count(out, "<h2>"), errs)
	}
	code, out, errs = runIO([]string{"preview", "-f", "svg", "--styles", "onedark,github", "--columns", "2", "postgres", "go"}, "")
	if code != 0 || !strings.HasPrefix(out, "<svg ") || strings.Count(out, "<g>") != 4 || !strings.Contains(out, "postgres · github") || strings.Contains(out, `stroke="#ff0000"`) {
		t.Errorf("preview -f svg: code %d, %d tiles, %q", code, strings.Count(out, "<g>"), errs)
	}
}

// TestSVG makes sure that --format svg draws a file, its line numbers and
// its parse errors.
func TestSVG(t *testing.T) {
	t.Parallel()
	code, out, errs := runIO([]string{"-f", "svg", "-n", "--filename", "x.go"}, "package main\n\nfunc main() {\n")
	switch {
	case code != 0:
		t.Fatalf("code %d, %q", code, errs)
	case !strings.HasPrefix(out, "<svg ") || strings.Count(out, "<g>") != 1:
		t.Errorf("expected one tile, got %q", out)
	case !strings.Contains(out, "x.go · onedark"):
		t.Errorf("expected the title, got %q", out)
	case !strings.Contains(out, `opacity="0.5">1 </tspan>`) || !strings.Contains(out, `>3 </tspan>`):
		t.Errorf("expected the line numbers, got %q", out)
	case !strings.Contains(out, `stroke="#ff0000"`):
		t.Errorf("expected the mark of the missing brace, got %q", out)
	}
}

// TestLanguagesJSON makes sure that transit languages --json gives each
// language with a grammar package that exists in the repository, and with
// the repository that grammars/grammars.json names for that grammar.
func TestLanguagesJSON(t *testing.T) {
	t.Parallel()
	code, out, errs := runIO([]string{"languages", "--json"}, "")
	if code != 0 {
		t.Fatalf("expected code 0, got %d and %q", code, errs)
	}
	var got []languageJSON
	if err := json.Unmarshal([]byte(out), &got); err != nil {
		t.Fatal(err)
	}
	if len(got) != len(languages) {
		t.Fatalf("expected %d languages, got %d", len(languages), len(got))
	}
	b, err := os.ReadFile(filepath.Join("..", "..", "grammars", "grammars.json"))
	if err != nil {
		t.Fatal(err)
	}
	var file struct {
		Grammars []struct {
			Package    string `json:"package"`
			Path       string `json:"path"`
			Repository string `json:"repository"`
		} `json:"grammars"`
	}
	if err := json.Unmarshal(b, &file); err != nil {
		t.Fatal(err)
	}
	// the folder of a grammar that xo writes is its path, and the folder of
	// another grammar is its package. A grammar of xo wins, because the set
	// also names the grammars that xo replaced.
	sources := make(map[string]string, len(file.Grammars))
	for _, g := range file.Grammars {
		if dir, ok := strings.CutPrefix(g.Path, "grammars/"); ok && g.Repository == xoSource {
			sources[dir] = g.Repository
		} else if sources[g.Package] == "" {
			sources[g.Package] = g.Repository
		}
	}
	for i, l := range got {
		if l.Name != languages[i].name {
			t.Errorf("expected the language %s, got %s", languages[i].name, l.Name)
		}
		if l.Aliases == nil || l.Extensions == nil || l.Filenames == nil || l.Interpreters == nil {
			t.Errorf("%s: expected [] for a list with no items, got null", l.Name)
		}
		dir, ok := strings.CutPrefix(l.Package, "github.com/xo/transit/grammars/")
		if !ok {
			t.Errorf("%s: expected a package of grammars, got %s", l.Name, l.Package)
			continue
		}
		if _, err := os.Stat(filepath.Join("..", "..", "grammars", dir, "parser.go")); err != nil {
			t.Errorf("%s: %v", l.Name, err)
		}
		if want := sources[dir]; l.Source != want {
			t.Errorf("%s: expected the source %s, got %s", l.Name, want, l.Source)
		}
	}
}

// TestLists makes sure of the subcommands languages and styles.
func TestLists(t *testing.T) {
	t.Parallel()
	code, out, _ := runIO([]string{"languages"}, "")
	if code != 0 || !strings.Contains(out, "postgres") || strings.Count(out, "\n") != len(languages)+1 {
		t.Errorf("languages: code %d, %q", code, out)
	}
	code, out, _ = runIO([]string{"styles"}, "")
	if code != 0 || !strings.Contains(out, "monokai\n") {
		t.Errorf("styles: code %d, %q", code, out)
	}
	code, out, _ = runIO([]string{"--version"}, "")
	if code != 0 || out != "transit 0.0.0-dev\n" {
		t.Errorf("--version: code %d, %q", code, out)
	}
}

// stripEscapes removes the escapes of a terminal from s.
func stripEscapes(s string) string {
	var b strings.Builder
	for i := 0; i < len(s); i++ {
		if s[i] == 0x1b {
			for i < len(s) && (s[i] < '@' || s[i] > '~' || s[i] == '[') {
				i++
			}
			continue
		}
		b.WriteByte(s[i])
	}
	return b.String()
}
