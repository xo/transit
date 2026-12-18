package main

import (
	"bufio"
	"bytes"
	"fmt"
	"strconv"
	"strings"
)

// language is a language of languages.yml, with the fields that the table
// uses.
type language struct {
	Name       string
	Aliases    []string
	Extensions []string
	TmScope    string
}

// parse reads languages.yml. The test module cannot import a YAML package
// (D15), so parse reads only the shape that languages.yml has: a line that
// starts a language holds its name and a colon, a field is indented by two
// spaces, and an item of a list field is indented by two spaces and starts
// with a dash. It returns the languages in the order of the file.
func parse(b []byte) ([]language, error) {
	var langs []language
	// inList reports whether the field before holds a list, and list is
	// where its items go, or nil for a list that the table does not use.
	inList := false
	var list *[]string
	s := bufio.NewScanner(bytes.NewReader(b))
	for n := 1; s.Scan(); n++ {
		line := s.Text()
		switch {
		case line == "" || line == "---" || strings.HasPrefix(line, "#"):
		case !strings.HasPrefix(line, " "):
			name, ok := strings.CutSuffix(line, ":")
			if !ok || name == "" {
				return nil, fmt.Errorf("line %d: expected the name of a language and a colon, got %q", n, line)
			}
			langs = append(langs, language{Name: name})
			inList, list = false, nil
		case len(langs) == 0:
			return nil, fmt.Errorf("line %d: expected the name of a language before its fields, got %q", n, line)
		case strings.HasPrefix(line, "  - "):
			if !inList {
				return nil, fmt.Errorf("line %d: expected a list field before the item %q", n, line)
			}
			v, err := unquote(line[len("  - "):])
			if err != nil {
				return nil, fmt.Errorf("line %d: %w", n, err)
			}
			if list != nil {
				*list = append(*list, v)
			}
		case strings.HasPrefix(line, "  ") && line[2] != ' ':
			key, value, ok := strings.Cut(line[2:], ":")
			if !ok {
				return nil, fmt.Errorf("line %d: expected a field and a colon, got %q", n, line)
			}
			value = strings.TrimSpace(value)
			l := &langs[len(langs)-1]
			inList, list = value == "", nil
			switch key {
			case "aliases":
				list = &l.Aliases
			case "extensions":
				list = &l.Extensions
			case "tm_scope":
				v, err := unquote(value)
				if err != nil {
					return nil, fmt.Errorf("line %d: %w", n, err)
				}
				l.TmScope = v
			}
			if list != nil && !inList {
				return nil, fmt.Errorf("line %d: expected the items of %s on the next lines, got %q", n, key, value)
			}
		default:
			return nil, fmt.Errorf("line %d: expected a language, a field or an item, got %q", n, line)
		}
	}
	if err := s.Err(); err != nil {
		return nil, fmt.Errorf("reading languages.yml: %w", err)
	}
	return langs, nil
}

// unquote returns a scalar of languages.yml without its double quotes.
func unquote(v string) (string, error) {
	if !strings.HasPrefix(v, `"`) {
		return v, nil
	}
	s, err := strconv.Unquote(v)
	if err != nil {
		return "", fmt.Errorf("unquoting %s: %w", v, err)
	}
	return s, nil
}

// parsePopular reads popular.yml, a list of the names of the popular
// languages, one item on each line.
func parsePopular(b []byte) (map[string]bool, error) {
	popular := make(map[string]bool)
	s := bufio.NewScanner(bytes.NewReader(b))
	for n := 1; s.Scan(); n++ {
		line := s.Text()
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		item, ok := strings.CutPrefix(line, "- ")
		if !ok {
			return nil, fmt.Errorf("line %d: expected an item, got %q", n, line)
		}
		name, err := unquote(item)
		if err != nil {
			return nil, fmt.Errorf("line %d: %w", n, err)
		}
		popular[name] = true
	}
	if err := s.Err(); err != nil {
		return nil, fmt.Errorf("reading popular.yml: %w", err)
	}
	return popular, nil
}
