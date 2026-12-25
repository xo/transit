// Command transit highlights the syntax of a text in a terminal, or as an
// HTML page, with the grammars and the styles of transit (D149). Each
// grammar of the repository is in the command, and each one has a short
// code sample, which the subcommand preview highlights:
//
//	transit [flags] [FILE...]
//	transit preview [flags] [LANGUAGE...]
//	transit languages [--json]
//	transit styles
//	transit generate [flags] [GRAMMAR]
//
// With no file, or with the file "-", the command reads the standard input.
// The subcommand generate runs the generator with a backend (D41).
package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
	"text/tabwriter"

	"github.com/xo/ox"
	// The blank import gives the format YAML of config.yaml.
	_ "github.com/xo/ox/yaml"

	"github.com/xo/transit/styles"
)

// These variables are set at build time, with -ldflags. When a build does
// not set version, as go install does not, ox replaces the placeholder
// 0.0.0-dev with the version of the module in the build info (D152).
var (
	name    = "transit"
	version = "0.0.0-dev"
)

// defaultStyle is the style when neither --style nor $TRANSIT_STYLE gives
// one. usql and hail use it too.
const defaultStyle = "onedark"

// The values of --format.
const (
	formatTerminal = "terminal"
	formatHTML     = "html"
	formatSVG      = "svg"
)

// maxHighlightSize is the size of the largest text that the command
// highlights. A tree-sitter parser holds the whole tree of a text in
// memory, so a larger text comes out as plain text, with a warning.
const maxHighlightSize = 16 << 20

// configPath returns the path of the config file of the command:
// config.yaml, or else config.yml, in the folder transit of the config
// folder of the user, such as ~/.config/transit/config.yaml, as usql has
// its own. It returns config.yaml when neither file exists, and "" when the
// user has no config folder. A test replaces it.
var configPath = func() string {
	dir, err := os.UserConfigDir()
	if err != nil {
		return ""
	}
	return configIn(filepath.Join(dir, "transit"))
}

// configIn returns the path of config.yaml in dir, or of config.yml when
// only that file exists.
func configIn(dir string) string {
	if yml := filepath.Join(dir, "config.yml"); !exists(filepath.Join(dir, "config.yaml")) && exists(yml) {
		return yml
	}
	return filepath.Join(dir, "config.yaml")
}

// exists reports whether a file exists.
func exists(path string) bool {
	_, err := os.Stat(path)
	return err == nil
}

func main() {
	os.Exit(run(context.Background(), os.Args[1:], os.Stdin, os.Stdout, os.Stderr))
}

// options is the flags of the command and of its subcommands.
type options struct {
	lang        string
	filename    string
	style       string
	format      string
	color       string
	colorDepth  string
	lineNumbers bool
	background  bool
	columns     int
	allStyles   bool
	styles      []string
	json        bool
	generate    generateOptions
}

// run runs the command with its arguments, writes an error to stderr, and
// returns the exit code.
func run(ctx context.Context, args []string, stdin io.Reader, stdout, stderr io.Writer) int {
	var o options
	err := ox.RunError(
		ctx,
		ox.Usage(name, "highlight the syntax of a text, with tree-sitter grammars"),
		ox.VersionString(version),
		ox.Defaults(
			ox.Spec("[flags] [FILE...]"),
			ox.Example(strings.Join([]string{
				"  transit main.go",
				"  transit -s dracula -n main.go",
				"  git show HEAD:main.go | transit --filename main.go",
				"  transit -f html query.sql > query.html",
				"  transit -f svg main.go > main.svg",
				"  transit preview go",
				"  transit preview --all-styles python",
				"  transit preview -f svg --styles onedark,github --columns 2 postgres > postgres.svg",
			}, "\n")),
		),
		ox.Pipe(stdin, stdout, stderr),
		ox.Args(args...),
		configFiles(),
		ox.Flags().
			String("lang", "the language of the text (default: from the file name, or from a #! line)", ox.Short("l"), ox.Spec("LANGUAGE"), ox.Bind(&o.lang)).
			String("filename", "the name of the file of the standard input, to find its language", ox.Spec("NAME"), ox.Bind(&o.filename)).
			String("style", "the name of a style, or the path of a style file", ox.Short("s"), ox.Spec("STYLE"), ox.Default(defaultStyle), ox.EnvVar("TRANSIT_STYLE"), ox.Bind(&o.style)).
			String("format", "the output: terminal, html or svg", ox.Short("f"), ox.Default(formatTerminal), ox.Valid(formatTerminal, formatHTML, formatSVG), ox.Bind(&o.format)).
			Int("columns", "the number of columns of the tiles of an SVG image", ox.Default(2), ox.Bind(&o.columns)).
			String("color", "when to write the colors of a terminal: auto, always or never", ox.Default("auto"), ox.Valid("auto", "always", "never"), ox.Bind(&o.color)).
			String("color-depth", "the colors of the terminal: auto, truecolor, 256 or 16", ox.Default("auto"), ox.Valid("auto", "truecolor", "256", "16"), ox.Bind(&o.colorDepth)).
			Bool("line-numbers", "write the number of each line", ox.Short("n"), ox.Bind(&o.lineNumbers)).
			Bool("background", "paint the background of the style", ox.Short("b"), ox.Bind(&o.background)).
			String("config", "the config file, which must exist (default: config.yaml in the config folder of transit)", ox.Spec("FILE"), ox.ConfigFlag(), ox.EnvVar("TRANSIT_CONFIG")).
			// with subcommands, ox gives the version as the command version,
			// and this flag keeps --version too, which build.sh checks
			Bool("version", "show version, then exit", ox.Short("v"), ox.Special("hook:version")),
		ox.Exec(func(ctx context.Context, files []string) error {
			return o.highlightFiles(ctx, files, stdin, stdout, stderr)
		}),
		ox.Sub(
			ox.Usage("preview", "highlight the code sample of each language"),
			ox.Help(ox.Spec("[flags] [LANGUAGE...]")),
			ox.Flags().
				Bool("all-styles", "highlight each sample in each style", ox.Bind(&o.allStyles)).
				Slice("styles", "the styles to highlight each sample in, separated by commas (default: --style)", ox.Spec("STYLE,..."), ox.Split(","), ox.Bind(&o.styles)),
			ox.Exec(func(ctx context.Context, names []string) error {
				return o.preview(ctx, names, stdout)
			}),
		),
		ox.Sub(
			ox.Usage("languages", "list the languages, their aliases and their file extensions"),
			ox.ValidArgs(0, 0),
			ox.Flags().
				Bool("json", "write JSON, with the Go package and the source of each grammar", ox.Bind(&o.json)),
			ox.Exec(func() error {
				if o.json {
					return writeLanguagesJSON(stdout)
				}
				return listLanguages(stdout)
			}),
		),
		ox.Sub(
			ox.Usage("styles", "list the names of the styles"),
			ox.ValidArgs(0, 0),
			ox.Exec(func() error {
				for _, s := range styles.Names() {
					if _, err := fmt.Fprintln(stdout, s); err != nil {
						return err
					}
				}
				return nil
			}),
		),
		ox.Sub(
			ox.Usage("generate", "generate a parser from the grammar.json of a grammar"),
			ox.Help(ox.Spec("[flags] [GRAMMAR]")),
			ox.ValidArgs(0, 1),
			ox.Flags().
				String("abi", fmt.Sprintf("the language ABI version to generate (default: %d); latest is %d", defaultGenerateABIVersion, latestABIVersion()), ox.EnvVar("TREE_SITTER_ABI_VERSION"), ox.Bind(&o.generate.abiVersion)).
				Bool("no-parser", "generate only node-types.json", ox.Bind(&o.generate.noParser)).
				String("output", "the folder of the generated source files", ox.Short("o"), ox.Bind(&o.generate.output)).
				Bool("disable-optimizations", "do not merge the parse states", ox.Bind(&o.generate.disableOptimizations)).
				String("backend", "the backend that writes the parser: c or go", ox.Default("c"), ox.Bind(&o.generate.backend)),
			ox.Exec(func(args []string) error {
				if len(args) > 0 {
					o.generate.grammarPath = args[0]
				}
				return runGenerate(&o.generate, stderr)
			}),
		),
	)
	if err != nil {
		eprintf(stderr, "Error: %s\n", err)
		return 1
	}
	return 0
}

// configFiles returns the option that reads the config file of the
// command. Each key of the file is the name of a flag, such as style or
// line-numbers, and a key of a subcommand is under its name, such as
// preview.all-styles. The command line and $TRANSIT_STYLE win over the file,
// and the file wins over the defaults. A file that does not exist gives the
// defaults.
func configFiles() ox.Option {
	var paths []string
	if p := configPath(); p != "" {
		paths = append(paths, p)
	}
	return ox.ConfigFiles(paths...)
}

// highlightFiles highlights each file, or the standard input when there is
// no file. A file named "-" is the standard input too.
func (o *options) highlightFiles(ctx context.Context, files []string, stdin io.Reader, stdout, stderr io.Writer) error {
	if len(files) == 0 {
		if isTerminal(stdin) {
			return errors.New("no input: give a file, or the text on the standard input. Try transit preview, or transit --help")
		}
		files = []string{"-"}
	}
	r, err := o.renderer(stdout)
	if err != nil {
		return err
	}
	var forced *language
	if o.lang != "" {
		var ok bool
		if forced, ok = findLanguage(o.lang); !ok {
			return fmt.Errorf("the language %q does not exist. Try transit languages", o.lang)
		}
	}
	h := newHighlighter()
	if err := r.begin(stdout, strings.Join(files, " ")); err != nil {
		return err
	}
	for _, file := range files {
		src, err := readInput(file, stdin)
		if err != nil {
			return err
		}
		l := forced
		if l == nil {
			fileName := file
			if file == "-" {
				fileName = o.filename
			}
			l, _ = detectLanguage(fileName, src)
		}
		names, errs := make([]mark, len(src)), []bool(nil)
		switch {
		case l == nil:
			// a text of a language that the command does not have is plain
		case len(src) > maxHighlightSize:
			eprintf(stderr, "Warning: %s has more than %d bytes, so it is not highlighted\n", file, maxHighlightSize)
		default:
			if names, errs, err = h.highlight(ctx, l, src); err != nil {
				return err
			}
		}
		title := ""
		switch {
		case r.format == formatSVG && file == "-":
			title = o.filename
		case r.format == formatSVG || r.format == formatHTML && len(files) > 1:
			title = file
		}
		if err := r.section(stdout, title, src, names, errs); err != nil {
			return err
		}
	}
	return r.end(stdout)
}

// readInput reads a file, or the standard input for "-".
func readInput(file string, stdin io.Reader) ([]byte, error) {
	if file == "-" {
		src, err := io.ReadAll(stdin)
		if err != nil {
			return nil, fmt.Errorf("reading the standard input: %w", err)
		}
		return src, nil
	}
	src, err := os.ReadFile(filepath.Clean(file))
	if err != nil {
		return nil, fmt.Errorf("reading %s: %w", file, err)
	}
	return src, nil
}

// renderer returns the renderer of the flags, for the output stdout.
func (o *options) renderer(stdout io.Writer) (*renderer, error) {
	style, err := loadStyle(o.style)
	if err != nil {
		return nil, err
	}
	r := &renderer{
		style:       style,
		format:      o.format,
		columns:     o.columns,
		lineNumbers: o.lineNumbers,
		background:  o.background,
	}
	switch o.color {
	case "always":
		r.color = true
	case "auto":
		r.color = isTerminal(stdout) && os.Getenv("NO_COLOR") == "" && os.Getenv("TERM") != "dumb"
	}
	switch o.colorDepth {
	case "truecolor":
		r.depth = depthTrueColor
	case "256":
		r.depth = depth256
	case "16":
		r.depth = depth16
	default:
		r.depth = detectDepth()
	}
	if r.format != formatTerminal {
		r.color = false
	}
	if r.color {
		enableEscapes(stdout)
	}
	return r, nil
}

// loadStyle returns the style of a name, or of a style file when the name
// is a path. A path that starts with ~/ is in the home folder of the user,
// so that config.yaml can name a style file there.
func loadStyle(name string) (*styles.Style, error) {
	if rest, ok := strings.CutPrefix(name, "~/"); ok {
		if home, err := os.UserHomeDir(); err == nil {
			name = filepath.Join(home, rest)
		}
	}
	if strings.ContainsAny(name, `/\`) || strings.HasSuffix(name, ".json") {
		data, err := os.ReadFile(filepath.Clean(name))
		if err != nil {
			return nil, fmt.Errorf("reading the style file: %w", err)
		}
		s, err := styles.Parse(data)
		if err != nil {
			return nil, fmt.Errorf("reading the style file %s: %w", name, err)
		}
		return s, nil
	}
	s, ok := styles.Get(name)
	if !ok {
		return nil, fmt.Errorf("the style %q does not exist. Try transit styles", name)
	}
	return s, nil
}

// detectDepth returns the depth of the colors of the terminal, from its
// environment variables.
func detectDepth() int {
	switch colorterm := strings.ToLower(os.Getenv("COLORTERM")); {
	case colorterm == "truecolor" || colorterm == "24bit":
		return depthTrueColor
	case os.Getenv("WT_SESSION") != "":
		// Windows Terminal
		return depthTrueColor
	}
	switch os.Getenv("TERM_PROGRAM") {
	case "iTerm.app", "WezTerm", "vscode", "ghostty":
		return depthTrueColor
	}
	if strings.Contains(os.Getenv("TERM"), "256color") {
		return depth256
	}
	return depth16
}

// isTerminal reports whether a reader or a writer is a terminal.
func isTerminal(v any) bool {
	f, ok := v.(*os.File)
	if !ok {
		return false
	}
	info, err := f.Stat()
	return err == nil && info.Mode()&os.ModeCharDevice != 0
}

// preview highlights the code sample of each language of names, or of every
// language when names is empty, in the style of the flags or in each style.
func (o *options) preview(ctx context.Context, names []string, stdout io.Writer) error {
	var langs []*language
	if len(names) == 0 {
		langs = languages
	}
	for _, n := range names {
		l, ok := findLanguage(n)
		if !ok {
			return fmt.Errorf("the language %q does not exist. Try transit languages", n)
		}
		langs = append(langs, l)
	}
	styleNames := []string{o.style}
	switch {
	case o.allStyles:
		styleNames = styles.Names()
	case len(o.styles) > 0:
		styleNames = o.styles
	}
	r, err := o.renderer(stdout)
	if err != nil {
		return err
	}
	h := newHighlighter()
	if err := r.begin(stdout, "transit preview"); err != nil {
		return err
	}
	for _, l := range langs {
		src, err := sample(l)
		if err != nil {
			return err
		}
		highlights, errs, err := h.highlight(ctx, l, src)
		if err != nil {
			return err
		}
		for _, styleName := range styleNames {
			if r.style, err = loadStyle(styleName); err != nil {
				return err
			}
			if err := r.section(stdout, l.name, src, highlights, errs); err != nil {
				return err
			}
			if r.format == formatTerminal {
				if _, err := fmt.Fprintln(stdout); err != nil {
					return err
				}
			}
		}
	}
	return r.end(stdout)
}

// languageJSON is a language in the output of transit languages --json. An
// extension has its first dot.
type languageJSON struct {
	Name         string   `json:"name"`
	Aliases      []string `json:"aliases"`
	Extensions   []string `json:"extensions"`
	Filenames    []string `json:"filenames"`
	Interpreters []string `json:"interpreters"`
	Package      string   `json:"package"`
	Source       string   `json:"source"`
}

// writeLanguagesJSON writes the languages as a JSON array, in the order of
// listLanguages. A list with no items is [], not null.
func writeLanguagesJSON(stdout io.Writer) error {
	out := make([]languageJSON, 0, len(languages))
	for _, l := range languages {
		out = append(out, languageJSON{
			Name:         l.name,
			Aliases:      append([]string{}, l.aliases...),
			Extensions:   dotted(l.extensions),
			Filenames:    append([]string{}, l.filenames...),
			Interpreters: append([]string{}, l.interpreters...),
			Package:      l.importPath(),
			Source:       l.repository(),
		})
	}
	enc := json.NewEncoder(stdout)
	enc.SetIndent("", "  ")
	if err := enc.Encode(out); err != nil {
		return fmt.Errorf("writing the languages: %w", err)
	}
	return nil
}

// dotted returns the extensions with their first dot, in a new slice.
func dotted(extensions []string) []string {
	out := make([]string, 0, len(extensions))
	for _, e := range extensions {
		out = append(out, "."+e)
	}
	return out
}

// listLanguages writes the name, the aliases and the file extensions of
// each language.
func listLanguages(stdout io.Writer) error {
	// a tabwriter keeps the text until Flush, which returns the error of a
	// write
	tw := tabwriter.NewWriter(stdout, 0, 8, 2, ' ', 0)
	_, _ = fmt.Fprintln(tw, "NAME\tALIASES\tEXTENSIONS")
	for _, l := range languages {
		_, _ = fmt.Fprintf(tw, "%s\t%s\t%s\n", l.name, strings.Join(l.aliases, " "), strings.Join(append(dotted(l.extensions), l.filenames...), " "))
	}
	return tw.Flush()
}
