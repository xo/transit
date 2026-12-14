package corpus

import (
	"errors"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

// This file ports the tests of parse_test_content in crates/cli/src/test.rs
// that the port of the corpus reader keeps (D35): the tests of the fields
// that the port has. The other tests check the report and the update of a
// corpus file, which the port leaves out.

// example is what a test expects of a corpus test. A nil Attributes
// expects the default attributes.
type example struct {
	Name       string
	Input      string
	Output     string
	Attributes *Attributes
}

// defaultAttributes returns the attributes of a test with no markers.
//
// defaultAttributes is TestAttributes::default.
func defaultAttributes() Attributes {
	return Attributes{Platform: true, Expectation: ExpectPass, Languages: []string{""}}
}

// checkContent parses content and compares its tests with want.
func checkContent(t *testing.T, content string, want []example) {
	t.Helper()
	entry, err := parseTestContent("the-filename", strings.TrimSpace(content), "")
	if err != nil {
		t.Fatal(err)
	}
	if entry.Name != "the-filename" || !entry.IsGroup {
		t.Fatalf("the group is %q, group %t", entry.Name, entry.IsGroup)
	}
	if len(entry.Children) != len(want) {
		t.Fatalf("found %d tests, want %d: %+v", len(entry.Children), len(want), entry.Children)
	}
	for i, w := range want {
		got := entry.Children[i]
		if got.Name != w.Name || string(got.Input) != w.Input || got.Output != w.Output {
			t.Errorf("test %d is %q %q %q, want %q %q %q", i, got.Name, got.Input, got.Output, w.Name, w.Input, w.Output)
		}
		want := defaultAttributes()
		if w.Attributes != nil {
			want = *w.Attributes
		}
		if !reflect.DeepEqual(got.Attributes, want) {
			t.Errorf("test %d has the attributes %+v, want %+v", i, got.Attributes, want)
		}
	}
}

func TestParseTestContentSimple(t *testing.T) {
	checkContent(t, `
===============
The first test
===============

a b c

---

(a
    (b c))

================
The second test
================
d
---
(d)
`, []example{
		{"The first test", "\na b c\n", "(a (b c))", nil},
		{"The second test", "d", "(d)", nil},
	})
}

func TestParseTestContentWithDashesInSourceCode(t *testing.T) {
	checkContent(t, `
==================
Code with dashes
==================
abc
---
defg
----
hijkl
-------

(a (b))

=========================
Code ending with dashes
=========================
abc
-----------
-------------------

(c (d))
`, []example{
		{"Code with dashes", "abc\n---\ndefg\n----\nhijkl", "(a (b))", nil},
		{"Code ending with dashes", "abc\n-----------", "(c (d))", nil},
	})
}

func TestParseTestContentWithEqualsInSourceCode(t *testing.T) {
	checkContent(t, `
==========
First
==========
a
===
b
---
(a)

==========
Second
==========
c
---
(c)
`, []example{
		{"First", "a\n===\nb", "(a)", nil},
		{"Second", "c", "(c)", nil},
	})
}

func TestParseTestContentWithSuffixedEqualsInSourceCode(t *testing.T) {
	// A suffixed `===` line inside a test body must not set the file's suffix
	checkContent(t, `
==========
First
==========
a
=== b
---
(a)

==========
Second
==========
c
---
(c)
`, []example{
		{"First", "a\n=== b", "(a)", nil},
		{"Second", "c", "(c)", nil},
	})
}

func TestParseTestContentWithBlankLineBeforeAttributes(t *testing.T) {
	skip := defaultAttributes()
	skip.Expectation = ExpectSkip
	checkContent(t, `
==========
First
==========
a
---
(a)

==========
Second

:skip
==========
b
---
(b)
`, []example{
		{"First", "a", "(a)", nil},
		{"Second", "b", "(b)", &skip},
	})
}

// TestParseTestContentHeaderLines is test_parse_test_content_header_lines.
// The port has no attributes_str, so it compares the names and the
// expectations.
func TestParseTestContentHeaderLines(t *testing.T) {
	type test struct {
		name        string
		expectation Expectation
	}
	for _, c := range []struct {
		header string
		tests  []test
	}{
		{"Test\n:skip  \n\n:error", []test{{"Test", ExpectSkip}}},
		{":nth-child selectors\n:skip", []test{{":nth-child selectors", ExpectSkip}}},
		{"Test\n  :skip", []test{{"Test\n  :skip", ExpectPass}}},
		{"First\nsecond\n\n:skip", []test{{"First\nsecond", ExpectSkip}}},
		// A blank line before the attributes must be followed by one.
		{"Test\n\n: a note", nil},
	} {
		content := "==========\n" + c.header + "\n==========\na\n---\n(b)\n"
		entry, err := parseTestContent("", content, "")
		if err != nil {
			t.Fatalf("%q: %v", c.header, err)
		}
		var got []test
		for _, child := range entry.Children {
			got = append(got, test{child.Name, child.Attributes.Expectation})
		}
		if !reflect.DeepEqual(got, c.tests) {
			t.Errorf("%q: the tests are %+v, want %+v", c.header, got, c.tests)
		}
	}
}

// TestParseTestContentWithTrailingWhitespaceInSuffixes makes sure that the
// trailing whitespace of a suffix does not count. Upstream adds no test.
func TestParseTestContentWithTrailingWhitespaceInSuffixes(t *testing.T) {
	checkContent(t, "===|||  \nFirst\n===|||\na\n---|||\t\n(a)\n\n===|||\nSecond\n===||| \r\nb\n---|||\n(b)", []example{
		{"First", "a", "(a)", nil},
		{"Second", "b", "(b)", nil},
	})
}

func TestParseTestContentWithTiedDividerLength(t *testing.T) {
	checkContent(t, `
==========
Tied dashes
==========
a
---
b
---
(c)
`, []example{
		{"Tied dashes", "a\n---\nb", "(c)", nil},
	})
}

func TestParseTestContentWithCommentsInSexp(t *testing.T) {
	checkContent(t, `
==================
sexp with comment
==================
code
---

; Line start comment
(a (b))

==================
sexp with comment between
==================
code
---

; Line start comment
(a
; ignore this
    (b)
    ; also ignore this
)

=========================
sexp with ';'
=========================
code
---

(MISSING ";")
`, []example{
		{"sexp with comment", "code", "(a (b))", nil},
		{"sexp with comment between", "code", "(a (b))", nil},
		{"sexp with ';'", "code", `(MISSING ";")`, nil},
	})
}

func TestParseTestContentWithNewlinesInTestNames(t *testing.T) {
	checkContent(t, `
===============
name
with
newlines
===============
a
---
(b)

====================
name with === signs
====================
code with ----
---
(d)
`, []example{
		{"name\nwith\nnewlines", "a", "(b)", nil},
		{"name with === signs", "code with ----", "(d)", nil},
	})
}

// TestParseTestAttributes checks the markers after the name of a test.
func TestParseTestAttributes(t *testing.T) {
	entry, err := parseTestContent("f", `==========
Skipped
:skip
:error
==========
a
---
(a)
==========
Languages
:language(x)
:language(y)
:fail-fast
:cst
:platform(nowhere)
==========
b
---
(b)
`, "")
	if err != nil {
		t.Fatal(err)
	}
	if len(entry.Children) != 2 {
		t.Fatalf("found %d tests, want 2", len(entry.Children))
	}
	if a := entry.Children[0].Attributes; a.Expectation != ExpectSkip {
		t.Errorf("the first test expects %d, want :skip, which wins over :error", a.Expectation)
	}
	a := entry.Children[1].Attributes
	if strings.Join(a.Languages, ",") != "x,y" || !a.FailFast || !a.CST || a.Platform {
		t.Errorf("the second test has the attributes %+v", a)
	}
}

func TestStripSexpFields(t *testing.T) {
	for _, c := range []struct{ in, want string }{
		{"(a key: (b) value: (c))", "(a (b) (c))"},
		{"(a (b))", "(a (b))"},
		{`(a ":": (b))`, `(a ":": (b))`},
		{"(a k-x: (b))", "(a k-x: (b))"},
	} {
		if got := StripSexpFields(c.in); got != c.want {
			t.Errorf("StripSexpFields(%q) = %q, want %q", c.in, got, c.want)
		}
	}
}

func TestNormalizeSexpOutput(t *testing.T) {
	got, hasFields := normalizeSexpOutput("\n(a\n  key: (b )\r\n  ; comment\n  (c))\n\n")
	if got != "(a key: (b) (c))" || !hasFields {
		t.Errorf("normalizeSexpOutput = %q, %t", got, hasFields)
	}
}

func TestParseTestsReadsAFolder(t *testing.T) {
	dir := t.TempDir()
	for name, content := range map[string]string{
		"b.txt":       "===\nB\n===\nb\n---\n(b)\n",
		"a.txt":       "===\nA\n===\na\n---\n(a)\n",
		".hidden.txt": "===\nH\n===\nh\n---\n(h)\n",
	} {
		if err := os.WriteFile(filepath.Join(dir, name), []byte(content), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	entry, err := Parse(dir)
	if err != nil {
		t.Fatal(err)
	}
	var names []string
	for _, file := range entry.Children {
		names = append(names, file.Name+"/"+file.Children[0].Name)
	}
	if got := strings.Join(names, " "); got != "a/A b/B" {
		t.Errorf("the tests are %s, want a/A b/B", got)
	}
}

// TestAttributeParameter makes sure that the parameter of an attribute is
// trimmed, and that an empty parameter is not an attribute.
func TestAttributeParameter(t *testing.T) {
	for _, c := range []struct {
		line, want string
		ok         bool
	}{
		{":language(json)", "json", true},
		{":language( json )", "json", true},
		{":language()", "", false},
		{":language( )", "", false},
		{":language(json", "", false},
		{":languages(json)", "", false},
	} {
		if got, ok := attributeParameter(c.line, ":language"); got != c.want || ok != c.ok {
			t.Errorf("attributeParameter(%q) = %q, %t, want %q, %t", c.line, got, ok, c.want, c.ok)
		}
	}
}

// TestParseTestWithMalformedMarkers is test_parse_test_with_malformed_markers.
func TestParseTestWithMalformedMarkers(t *testing.T) {
	for _, c := range []struct {
		attributes string
		want       FileError
	}{
		{":skip(windows)", FileError{Line: 3, Attribute: ":skip", Kind: UnexpectedParameter}},
		{":language()", FileError{Line: 3, Attribute: ":language", Kind: MissingParameter}},
		{":skp", FileError{Line: 3, Attribute: ":skp", Kind: UnknownAttribute}},
		{":error\n:skp", FileError{Line: 4, Attribute: ":skp", Kind: UnknownAttribute}},
		{":language()\n\nmore", FileError{Line: 5, Text: "more", Kind: NotAnAttribute}},
		{":error\n  :skip", FileError{Line: 4, Text: "  :skip", Kind: NotAnAttribute}},
		{":error\n(a)", FileError{Line: 4, Text: "(a)", Kind: NotAnAttribute}},
	} {
		content := "==========\nTest\n" + c.attributes + "\n==========\na\n---\n(b)\n"
		_, err := parseTestContent("the-filename", content, "")
		var got *FileError
		if !errors.As(err, &got) || *got != c.want {
			t.Errorf("parseTestContent returns the error %v, want %v", err, &c.want)
		}
	}
}

// TestParseTestContentWithoutDivider is
// test_parse_test_content_without_divider.
func TestParseTestContentWithoutDivider(t *testing.T) {
	_, err := parseTestContent("the-filename", "==========\nNo divider\n==========\na\n(a)\n", "")
	var got *FileError
	if want := (FileError{Line: 3, Kind: MissingDivider}); !errors.As(err, &got) || *got != want {
		t.Errorf("parseTestContent returns the error %v, want %v", err, &want)
	}
}
