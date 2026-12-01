// Package samples holds a short code sample of each language of the command
// transit, one file for each language, such as go.txt (D149). The command
// highlights them with its subcommand preview, and draws the images of the
// highlighting in docs/images. The package imports only the standard
// library, as the root module does (D11).
package samples

import (
	"embed"
	"io/fs"
	"slices"
	"strings"
)

// files holds the samples, in <language>.txt.
//
//go:embed *.txt
var files embed.FS

// Get returns the code sample of a language, by its name in the command
// transit, such as "go" or "php_only". It returns false when the language
// has no sample.
func Get(name string) ([]byte, bool) {
	if name == "" || strings.ContainsAny(name, "/\\.") {
		return nil, false
	}
	src, err := files.ReadFile(name + ".txt")
	if err != nil {
		return nil, false
	}
	return src, true
}

// Names returns the names of the languages that have a sample, sorted.
func Names() []string {
	entries, err := fs.ReadDir(files, ".")
	if err != nil {
		// the embedded folder always reads
		panic(err)
	}
	var names []string
	for _, e := range entries {
		if name, ok := strings.CutSuffix(e.Name(), ".txt"); ok {
			names = append(names, name)
		}
	}
	slices.Sort(names)
	return names
}
