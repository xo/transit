package main

import (
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"github.com/xo/transit/generate"
	"github.com/xo/transit/generate/backend/c"
	golang "github.com/xo/transit/generate/backend/go"
)

// This file ports the parts of crates/cli/src/main.rs that run the
// generator: the subcommand generate with Generate::run. main.go gives it
// its flags with ox (D149). It leaves out the flags that need a part of
// upstream that transit does not port: the JavaScript runtime (D17), the
// log, --report-states-for-rule, the JSON summary, and the deprecated
// --build. It adds --backend, because the
// generator has backends (D8). The Go backend writes a grammar package, so
// generate calls golang.PackageInDirectory for it, in place of
// generate.ParserInDirectory.

// defaultGenerateABIVersion is the ABI version that generate writes when the
// flag --abi is not given.
//
// defaultGenerateABIVersion is DEFAULT_GENERATE_ABI_VERSION.
const defaultGenerateABIVersion = 15

// generateOptions is the flags of the subcommand generate.
//
// generateOptions is Generate.
type generateOptions struct {
	grammarPath          string
	abiVersion           string
	noParser             bool
	output               string
	disableOptimizations bool
	backend              string
}

// runGenerate runs the subcommand generate.
//
// runGenerate is Generate::run.
func runGenerate(opts *generateOptions, stderr io.Writer) error {
	var err error
	abiVersion := defaultGenerateABIVersion
	switch {
	case opts.abiVersion == "latest":
		abiVersion = generate.LanguageVersion
	case opts.abiVersion != "":
		if abiVersion, err = strconv.Atoi(opts.abiVersion); err != nil {
			return errors.New("invalid abi version flag")
		}
	}
	if opts.backend != "c" && opts.backend != "go" {
		return fmt.Errorf("the backend %q does not exist. The backends are: c, go", opts.backend)
	}
	optimizations := generate.OptLevelMergeStates
	if opts.disableOptimizations {
		optimizations = 0
	}
	currentDir, err := os.Getwd()
	if err != nil {
		return fmt.Errorf("finding the working folder: %w", err)
	}

	var diagnostics []generate.Diagnostic
	if opts.backend == "go" {
		dir := opts.grammarPath
		switch {
		case dir == "":
			dir = currentDir
		case filepath.Ext(dir) == ".json":
			// the grammar.json of the package names its folder
			dir = filepath.Dir(dir)
		}
		err = golang.PackageInDirectory(dir, opts.output, abiVersion, !opts.noParser, optimizations, &diagnostics)
	} else {
		err = generate.ParserInDirectory(currentDir, opts.output, opts.grammarPath, abiVersion, !opts.noParser, optimizations, c.Backend{}, &diagnostics)
	}
	for _, d := range diagnostics {
		eprintf(stderr, "Warning: %s\n", d)
	}
	if err != nil {
		// upstream keeps only the text of the error, under a context
		return fmt.Errorf("%s", causedBy("Error when generating parser", err.Error()))
	}
	return nil
}

// causedBy writes an error with its context as the Debug of an anyhow error
// does: the context, a blank line, "Caused by:", and the cause with each line
// indented by four spaces. It ports nothing of upstream.
func causedBy(context, cause string) string {
	var b strings.Builder
	b.WriteString(context + "\n\nCaused by:\n")
	for i, line := range strings.Split(strings.TrimSuffix(cause, "\n"), "\n") {
		if i > 0 {
			b.WriteString("\n")
		}
		b.WriteString("    " + line)
	}
	return b.String()
}

// eprintf writes a line to stderr. A line that fails to write is not worth an
// error of its own, as the logger of upstream does not report one either, so
// eprintf drops the error. It ports nothing of upstream.
func eprintf(w io.Writer, format string, args ...any) {
	_, _ = fmt.Fprintf(w, format, args...)
}

// latestABIVersion is the latest language ABI version that the generator
// writes, for the help of --abi. It ports nothing of upstream.
func latestABIVersion() int {
	return generate.LanguageVersion
}
