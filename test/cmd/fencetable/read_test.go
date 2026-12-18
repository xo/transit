package main

import (
	"reflect"
	"strings"
	"testing"
)

// sample holds the shapes of languages.yml that parse reads.
const sample = `# a comment
---
Alpha:
  type: programming
  aliases:
  - al
  - "a b"
  extensions:
  - ".a"
  - ".shared"
  - ".TIE"
  interpreters:
  - alpha
  tm_scope: source.alpha
Beta Lang:
  extensions:
  - ".b"
  - ".shared"
  - ".tie"
  tm_scope: "source.beta"
Gamma:
  extensions:
  - ".shared"
  - ".tie"
  tm_scope: none
Delta:
  extensions:
  - ".d"
  - ".tie"
  tm_scope: source.delta
`

func TestParse(t *testing.T) {
	langs, err := parse([]byte(sample))
	if err != nil {
		t.Fatal(err)
	}
	expected := []language{
		{Name: "Alpha", Aliases: []string{"al", "a b"}, Extensions: []string{".a", ".shared", ".TIE"}, TmScope: "source.alpha"},
		{Name: "Beta Lang", Extensions: []string{".b", ".shared", ".tie"}, TmScope: "source.beta"},
		{Name: "Gamma", Extensions: []string{".shared", ".tie"}, TmScope: "none"},
		{Name: "Delta", Extensions: []string{".d", ".tie"}, TmScope: "source.delta"},
	}
	if !reflect.DeepEqual(langs, expected) {
		t.Errorf("expected %+v, got %+v", expected, langs)
	}
}

func TestParseErrors(t *testing.T) {
	for _, src := range []string{
		"  type: data\n",
		"Alpha:\n  - item\n",
		"Alpha:\n  extensions: [\".a\"]\n",
		"Alpha:\n    deep: x\n",
		"Alpha:\n  tm_scope: \"unterminated\n",
		"Alpha\n",
	} {
		if _, err := parse([]byte(src)); err == nil {
			t.Errorf("parse(%q): expected an error, got none", src)
		}
	}
}

func TestBuild(t *testing.T) {
	langs, err := parse([]byte(sample))
	if err != nil {
		t.Fatal(err)
	}
	entries, _, err := build(langs, map[string]bool{"Delta": true})
	if err != nil {
		t.Fatal(err)
	}
	got := make(map[string]string)
	for _, e := range entries {
		got[e.word] = langs[e.lang].Name
	}
	expected := map[string]string{
		"alpha":     "Alpha",
		"al":        "Alpha",
		"a":         "Alpha",
		"beta-lang": "Beta Lang",
		"b":         "Beta Lang",
		"gamma":     "Gamma",
		"delta":     "Delta",
		"d":         "Delta",
		// The first extension of Gamma wins over the other extensions of
		// Alpha and Beta Lang, though Gamma has the tm_scope none.
		"shared": "Gamma",
		// Of the other extensions of Alpha, Beta Lang, Gamma and Delta,
		// Delta wins, because it has a tm_scope and it is popular.
		"tie": "Delta",
	}
	if !reflect.DeepEqual(got, expected) {
		t.Errorf("expected %v, got %v", expected, got)
	}
	// Without a popular language, Alpha and Beta Lang and Delta tie on
	// tie, and the word is not in the table.
	entries, report, err := build(langs, nil)
	if err != nil {
		t.Fatal(err)
	}
	for _, e := range entries {
		if e.word == "tie" {
			t.Errorf("expected no entry for tie, got %s", langs[e.lang].Name)
		}
	}
	if !strings.Contains(strings.Join(report, "\n"), "tie: none of Alpha, Beta Lang, Gamma, Delta") {
		t.Errorf("expected the report to name the tie, got %q", report)
	}
}

func TestBuildDuplicateAlias(t *testing.T) {
	langs := []language{
		{Name: "One", Aliases: []string{"x"}},
		{Name: "Two", Aliases: []string{"X"}},
	}
	if _, _, err := build(langs, nil); err == nil {
		t.Error("expected an error for an alias of two languages, got none")
	}
}
