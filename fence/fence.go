// Package fence maps the word of a fenced code block of Markdown, such as
// sh, yml or rust,ignore, to the name of a language (D146).
//
// The table comes from the names, the aliases and the extensions of the
// languages in languages.yml of Linguist, which GitHub uses to find the
// language of a fence. A name that Lookup returns is the name of a language
// in that file, such as "Shell", "YAML" or "Rust".
//
// The package returns a name, not a grammar, and it imports no grammar
// package. The consumer maps each name to the grammar packages that it
// imports, such as "Go" to the package golang of the module
// github.com/xo/transit/grammars/go.
//
// The command test/cmd/fencetable writes table.go. licenses/linguist/LICENSE
// holds the license of Linguist.
package fence

import (
	"slices"
	"strings"
	"unicode"
)

// word is a fence word and the index in names of its language.
type word struct {
	word string
	lang uint16
}

// Lookup returns the name of the language of a fence word, and whether the
// table holds the word.
//
// Lookup takes the first word of the info string of the fence, or the whole
// info string. It removes the white space at the start. It removes a
// leading brace and a dot after it, so that {.python} and .py match, as in
// the attributes of Pandoc. It cuts the word at the first comma, brace or
// white space, so that rust,ignore matches rust. It then looks up the word
// in lowercase.
func Lookup(info string) (string, bool) {
	s := strings.TrimLeftFunc(info, unicode.IsSpace)
	if t, ok := strings.CutPrefix(s, "{"); ok {
		s = strings.TrimLeftFunc(t, unicode.IsSpace)
	}
	s = strings.TrimPrefix(s, ".")
	if i := strings.IndexFunc(s, isCut); i >= 0 {
		s = s[:i]
	}
	if s == "" {
		return "", false
	}
	s = strings.ToLower(s)
	i, ok := slices.BinarySearchFunc(words[:], s, func(w word, s string) int {
		return strings.Compare(w.word, s)
	})
	if !ok {
		return "", false
	}
	return names[words[i].lang], true
}

// Names returns the name of each language of the table, in the order of
// languages.yml. Each name that Lookup returns is in the list.
func Names() []string {
	return slices.Clone(names[:])
}

// isCut reports whether Lookup cuts a fence word at r.
func isCut(r rune) bool {
	return r == ',' || r == '{' || r == '}' || unicode.IsSpace(r)
}
