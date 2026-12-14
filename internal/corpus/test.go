package corpus

import (
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"slices"
	"strings"
	"unicode"
	"unicode/utf8"
)

// This file ports the parts of crates/cli/src/test.rs that read a corpus:
// parse_tests and the functions that it calls, normalize_sexp_output and
// strip_sexp_fields. It leaves out what `tree-sitter test` needs to update a
// corpus file, to print a report and to measure the speed of a parse. The
// warnings of parse_header go nowhere, because the log of the command is not
// ported (D41).

// parseDelimiterLine reports whether a line is 3 or more repetitions of c
// followed by an optional suffix. It returns the number of repetitions and
// the suffix, which is empty when there is none.
//
// parseDelimiterLine is parse_delimiter_line.
func parseDelimiterLine(line string, c byte) (int, string, bool) {
	delimLen := len(line) - len(strings.TrimLeft(line, string(c)))
	if delimLen < 3 {
		return 0, "", false
	}
	suffix := strings.TrimRight(line[delimLen:], "\r\n")
	return delimLen, suffix, true
}

// normalizeSexpOutput normalizes the expected sexp output: it removes the
// comment lines (lines starting with `;`), collapses the whitespace, and
// removes the spaces before the closing parens. It also reports whether the
// output names a field.
//
// normalizeSexpOutput is normalize_sexp_output.
func normalizeSexpOutput(raw string) (string, bool) {
	result := make([]byte, 0, len(raw))
	prevWasSpace := false

	for line := range lines(raw) {
		// Skip comment lines: lines whose first non-whitespace character is `;`
		if strings.HasPrefix(strings.TrimLeftFunc(line, unicode.IsSpace), ";") {
			continue
		}
		for _, ch := range line {
			if unicode.IsSpace(ch) {
				if !prevWasSpace && len(result) != 0 {
					result = append(result, ' ')
					prevWasSpace = true
				}
			} else {
				if ch == ')' && prevWasSpace {
					// remove trailing space before `)`
					result = result[:len(result)-1]
				}
				result = utf8.AppendRune(result, ch)
				prevWasSpace = false
			}
		}
		// Line boundary counts as whitespace
		if len(result) != 0 && !prevWasSpace {
			result = append(result, ' ')
			prevWasSpace = true
		}
	}

	// No leading whitespace
	out := strings.TrimRightFunc(string(result), unicode.IsSpace)
	hasFields := strings.Contains(out, ": (")

	return out, hasFields
}

// lines yields the lines of a text as str::lines does: each line without
// its "\n" or "\r\n", and no empty line after a last "\n".
func lines(s string) func(func(string) bool) {
	return func(yield func(string) bool) {
		for s != "" {
			line, rest, found := strings.Cut(s, "\n")
			if !found {
				rest = ""
			}
			if !yield(strings.TrimSuffix(line, "\r")) {
				return
			}
			s = rest
		}
	}
}

// Expectation is what a corpus test expects.
//
// Expectation is TestExpectation.
type Expectation uint8

// The expectations of a corpus test.
const (
	ExpectPass Expectation = iota
	ExpectError
	ExpectSkip
)

// Attributes are the attributes of a corpus test, from the lines after
// its name.
//
// Attributes is TestAttributes.
type Attributes struct {
	Platform    bool
	FailFast    bool
	Expectation Expectation
	CST         bool
	Languages   []string
}

// Entry is a group of corpus tests or one corpus test, an example.
// A group has children, and an example has an input and an output.
//
// Entry is TestEntry, an enum with data upstream. The port keeps the
// fields that the tests of a grammar read.
type Entry struct {
	Name     string
	Children []Entry
	IsGroup  bool
	FilePath string

	Input      []byte
	Output     string
	HasFields  bool
	Attributes Attributes
}

// Parse reads the corpus tests of a file, or of each file in a folder
// and its subfolders. The name of each group is the name of its file or
// folder without the extension.
//
// Parse is parse_tests.
func Parse(path string) (Entry, error) {
	name := strings.TrimSuffix(filepath.Base(path), filepath.Ext(path))
	info, err := os.Stat(path)
	if err != nil {
		return Entry{}, err
	}
	if info.IsDir() {
		entries, err := os.ReadDir(path)
		if err != nil {
			return Entry{}, err
		}
		var childPaths []string
		for _, entry := range entries {
			hidden := strings.HasPrefix(entry.Name(), ".")
			if !hidden {
				childPaths = append(childPaths, filepath.Join(path, entry.Name()))
			}
		}
		slices.SortFunc(childPaths, func(a, b string) int {
			return strings.Compare(filepath.Base(a), filepath.Base(b))
		})
		group := Entry{Name: name, IsGroup: true}
		for _, p := range childPaths {
			child, err := Parse(p)
			if err != nil {
				return Entry{}, err
			}
			group.Children = append(group.Children, child)
		}
		return group, nil
	}
	content, err := os.ReadFile(path)
	if err != nil {
		return Entry{}, err
	}
	entry, err := parseTestContent(name, string(content), path)
	if err != nil {
		return Entry{}, fmt.Errorf("Error in test file %s: %w", path, err)
	}
	return entry, nil
}

// StripSexpFields replaces ` word: (` with ` (` throughout the string. It is
// for the output of Node.String, where the elements are separated by single
// spaces.
//
// StripSexpFields is strip_sexp_fields.
func StripSexpFields(sexp string) string {
	var result strings.Builder
	result.Grow(len(sexp))
	remaining := sexp
	for {
		pos := strings.Index(remaining, ": (")
		if pos < 0 {
			break
		}
		// Walk backwards from the `:` to find the field name and preceding space.
		if spacePos := strings.LastIndexByte(remaining[:pos], ' '); spacePos >= 0 {
			word := remaining[spacePos+1 : pos]
			if word != "" && strings.IndexFunc(word, func(r rune) bool { return !isWordByte(r) }) < 0 {
				// Emit everything up to and including the space, then `(`
				result.WriteString(remaining[:spacePos+1])
				result.WriteByte('(')
				remaining = remaining[pos+3:]
				continue
			}
		}
		// Not a field pattern: emit through `: (` and keep going
		result.WriteString(remaining[:pos+3])
		remaining = remaining[pos+3:]
	}
	result.WriteString(remaining)
	return result.String()
}

// isWordByte reports whether r is an ASCII letter, an ASCII digit or an
// underscore.
func isWordByte(r rune) bool {
	return r == '_' || r >= '0' && r <= '9' || r >= 'a' && r <= 'z' || r >= 'A' && r <= 'Z'
}

// suffixMatches reports whether the suffix of a delimiter line matches the
// first suffix of the file.
//
// suffixMatches is suffix_matches.
func suffixMatches(firstSuffix *string, suffix string) bool {
	if firstSuffix == nil {
		return suffix == ""
	}
	return suffix != "" && *firstSuffix == suffix
}

// pendingTest is the header of a test, kept while the scan looks for the end
// of its body.
//
// pendingTest is PendingTest.
type pendingTest struct {
	Name          string
	Attributes    Attributes
	bodyStartLine int
}

// currentOS returns the name of the operating system as
// std::env::consts::OS gives it.
func currentOS() string {
	if runtime.GOOS == "darwin" {
		return "macos"
	}
	return runtime.GOOS
}

// isAttributeLine reports whether a header line is an attribute line: it
// starts with `:`, with no whitespace before its first `(` or its end.
//
// isAttributeLine is is_attribute_line.
func isAttributeLine(line string) bool {
	line = strings.TrimRightFunc(line, unicode.IsSpace)
	name, _, _ := strings.Cut(line, "(")
	return strings.HasPrefix(line, ":") && !strings.ContainsFunc(name, unicode.IsSpace)
}

// FileError is a malformed corpus test: an attribute of its header, or a
// test with no `---` line.
//
// FileError is TestFileError.
type FileError struct {
	// Line is the number of the line of the attribute, or of the closing
	// `===` line of a test with no `---` line, from 1.
	Line int
	// Attribute is the attribute, such as ":skip", or empty.
	Attribute string
	// Text is the line of a NotAnAttribute error, or empty.
	Text string
	// Kind is what is wrong with the test.
	Kind FileErrorKind
}

// FileErrorKind is what is wrong with a test, a variant of TestFileError.
type FileErrorKind uint8

// The kinds of a FileError.
const (
	// MissingParameter is an attribute that takes a parameter and has none.
	MissingParameter FileErrorKind = iota
	// UnexpectedParameter is an attribute that takes no parameter and has
	// one.
	UnexpectedParameter
	// UnknownAttribute is a line that looks like an attribute and is not
	// one.
	UnknownAttribute
	// NotAnAttribute is a line after an attribute that is not one.
	NotAnAttribute
	// MissingDivider is a test with no `---` line.
	MissingDivider
)

// Error returns the text of the error.
func (e *FileError) Error() string {
	switch e.Kind {
	case MissingParameter:
		return fmt.Sprintf("Line %d: `%s` takes a non-empty parameter in parentheses", e.Line, e.Attribute)
	case UnexpectedParameter:
		return fmt.Sprintf("Line %d: `%s` does not take a parameter", e.Line, e.Attribute)
	case UnknownAttribute:
		return fmt.Sprintf("Line %d: `%s` is not a test attribute", e.Line, e.Attribute)
	case NotAnAttribute:
		return fmt.Sprintf("Line %d: `%s` follows an attribute, but is not one", e.Line, e.Text)
	default:
		return fmt.Sprintf("Line %d: the test has no `---` line", e.Line)
	}
}

// parseHeader tries to parse a header block (the opening `===`, the name and
// the markers, and the closing `===`) that starts at lines[startLine]. It
// returns the header and the index of the line after the closing `===`, and
// false when lines[startLine] is not a matching `===` delimiter. It returns
// an error if the header has a malformed or unknown attribute, or a line
// after its attributes that is not one.
//
// parseHeader is parse_header.
func parseHeader(lines []string, firstSuffix *string, startLine int) (pendingTest, int, bool, error) {
	_, suffix, ok := parseDelimiterLine(lines[startLine], '=')
	if !ok || !suffixMatches(firstSuffix, suffix) {
		return pendingTest{}, 0, false, nil
	}

	// Collect name and attribute lines until the closing `===` line.
	var testName strings.Builder
	seenMarker, seenSkip, seenError := false, false, false
	var platform *bool
	failFast, cst := false, false
	var languages []string
	var attributeError error

	lineNum := startLine + 1
	for lineNum < len(lines) {
		if _, closingSuffix, ok := parseDelimiterLine(lines[lineNum], '='); ok && suffixMatches(firstSuffix, closingSuffix) {
			break
		}
		trimmed := strings.TrimRightFunc(lines[lineNum], unicode.IsSpace)
		isAttribute := isAttributeLine(trimmed)
		// Reject a blank line in the name region so a literal `===` inside a
		// test body can't be mistaken for an opening delimiter. Blank lines
		// are allowed as visual separators before an attribute line and
		// between attributes.
		if trimmed == "" && !seenMarker && !nextLineIsAttribute(lines[lineNum+1:]) {
			return pendingTest{}, 0, false, nil
		}
		// Any attribute line ends the name, even a malformed one.
		seenMarker = seenMarker || isAttribute
		head, _, _ := strings.Cut(trimmed, "(")
		switch {
		case (head == ":skip" || head == ":fail-fast" || head == ":error" || head == ":cst") && head != trimmed:
			attributeError = &FileError{Line: lineNum + 1, Attribute: head, Kind: UnexpectedParameter}
		case head == ":skip":
			seenSkip = true
		case head == ":platform":
			if platforms, ok := attributeParameter(trimmed, ":platform"); ok {
				p := (platform != nil && *platform) || platforms == currentOS()
				platform = &p
			} else {
				attributeError = &FileError{Line: lineNum + 1, Attribute: head, Kind: MissingParameter}
			}
		case head == ":fail-fast":
			failFast = true
		case head == ":error":
			seenError = true
		case head == ":language":
			if lang, ok := attributeParameter(trimmed, ":language"); ok {
				languages = append(languages, lang)
			} else {
				attributeError = &FileError{Line: lineNum + 1, Attribute: head, Kind: MissingParameter}
			}
		case head == ":cst":
			cst = true
		case isAttribute:
			attributeError = &FileError{Line: lineNum + 1, Attribute: head, Kind: UnknownAttribute}
		case trimmed == "":
		case !seenMarker:
			// This line is part of the test name. Upstream warns when it holds
			// a token that looks like an attribute marker.
			testName.WriteString(lines[lineNum])
		default:
			attributeError = &FileError{Line: lineNum + 1, Text: trimmed, Kind: NotAnAttribute}
		}
		lineNum++
	}

	if lineNum >= len(lines) {
		// No closing `===` line found.
		return pendingTest{}, 0, false, nil
	}

	// The closing `===` line shows that this block is a header, so its malformed attribute is an
	// error. A block without a closing line is part of a test body.
	if attributeError != nil {
		return pendingTest{}, 0, false, attributeError
	}

	var expectation Expectation
	switch {
	case seenSkip:
		// with :error too, upstream warns and drops :error
		expectation = ExpectSkip
	case seenError:
		expectation = ExpectError
	default:
		expectation = ExpectPass
	}

	if len(languages) == 0 {
		languages = append(languages, "")
	}

	pending := pendingTest{
		Name: strings.TrimRightFunc(testName.String(), unicode.IsSpace),
		Attributes: Attributes{
			Platform:    platform == nil || *platform,
			FailFast:    failFast,
			Expectation: expectation,
			CST:         cst,
			Languages:   languages,
		},
		bodyStartLine: lineNum + 1,
	}

	// +1 to consume the closing `===` line
	return pending, lineNum + 1, true, nil
}

// nextLineIsAttribute reports whether the first line that is not blank is
// an attribute line.
func nextLineIsAttribute(lines []string) bool {
	for _, line := range lines {
		if strings.TrimRightFunc(line, unicode.IsSpace) != "" {
			return isAttributeLine(line)
		}
	}
	return false
}

// attributeParameter returns the parameter of an attribute line like
// `:language(json)`, or false if the line is not name followed by a
// non-empty parameter in parentheses.
//
// attributeParameter is attribute_parameter.
func attributeParameter(line, name string) (string, bool) {
	s, ok := strings.CutPrefix(line, name+"(")
	if !ok {
		return "", false
	}
	s, ok = strings.CutSuffix(s, ")")
	if s = strings.TrimSpace(s); !ok || s == "" {
		return "", false
	}
	return s, true
}

// parseTestContent splits the content of a corpus file into its tests. It
// returns an error if a header has a malformed attribute.
//
// parseTestContent is parse_test_content.
func parseTestContent(name, content, filePath string) (Entry, error) {
	var children []Entry
	lines := strings.SplitAfter(content, "\n")
	if lines[len(lines)-1] == "" {
		lines = lines[:len(lines)-1]
	}

	// The first header in the file sets the suffix that every header and divider must carry.
	var firstSuffix *string
	var prevTest pendingTest
	lineNum := -1
	for i, line := range lines {
		_, suffix, ok := parseDelimiterLine(line, '=')
		if !ok {
			continue
		}
		var s *string
		if suffix != "" {
			s = &suffix
		}
		pending, bodyStartLine, ok, err := parseHeader(lines, s, i)
		if err != nil {
			return Entry{}, err
		}
		if ok {
			firstSuffix, prevTest, lineNum = s, pending, bodyStartLine
			break
		}
	}
	if lineNum < 0 {
		return Entry{Name: name, Children: children, IsGroup: true, FilePath: filePath}, nil
	}

	// Scan for header blocks and build test entries from the bodies between them.
	for lineNum < len(lines) {
		pending, bodyStartLine, ok, err := parseHeader(lines, firstSuffix, lineNum)
		if err != nil {
			return Entry{}, err
		}
		if !ok {
			lineNum++
			continue
		}

		openingLine := lineNum
		lineNum = bodyStartLine

		// Process the PREVIOUS test's body now that we know where it ends.
		entry, err := buildTestEntry(lines[prevTest.bodyStartLine:openingLine], firstSuffix, prevTest)
		if err != nil {
			return Entry{}, err
		}
		children = append(children, entry)

		prevTest = pending
	}

	// Process the last test's body (terminated by end of content).
	entry, err := buildTestEntry(lines[prevTest.bodyStartLine:], firstSuffix, prevTest)
	if err != nil {
		return Entry{}, err
	}
	children = append(children, entry)

	return Entry{Name: name, Children: children, IsGroup: true, FilePath: filePath}, nil
}

// buildTestEntry builds a single test entry from the body lines between a
// header and the next header. It finds the longest matching `---` divider to
// separate the input from the expected output. It returns an error if the
// body has no `---` divider.
//
// buildTestEntry is build_test_entry.
func buildTestEntry(bodyLines []string, firstSuffix *string, pending pendingTest) (Entry, error) {
	// Find the longest `---` divider line in the body whose suffix matches.
	dividerLine := -1
	bestTotalLen := 0
	for j, line := range bodyLines {
		if delimLen, suffix, ok := parseDelimiterLine(line, '-'); ok && suffixMatches(firstSuffix, suffix) {
			totalLen := delimLen + len(suffix)
			// For ties prefer the later candidate, as an earlier same-length
			// `---` is a literal in the input.
			if totalLen >= bestTotalLen {
				dividerLine = j
				bestTotalLen = totalLen
			}
		}
	}
	if dividerLine < 0 {
		// bodyStartLine is the 1-based line of the header's closing `===`.
		return Entry{}, &FileError{Line: pending.bodyStartLine, Kind: MissingDivider}
	}

	// Input: lines before the divider, with the trailing newline stripped.
	input := []byte(strings.Join(bodyLines[:dividerLine], ""))
	if n := len(input); n > 0 && input[n-1] == '\n' {
		input = input[:n-1]
	}
	if n := len(input); n > 0 && input[n-1] == '\r' {
		input = input[:n-1]
	}

	// Output: lines after the divider.
	outputStr := strings.Join(bodyLines[dividerLine+1:], "")

	var output string
	var hasFields bool
	if pending.Attributes.CST {
		output = strings.TrimSpace(outputStr)
	} else {
		output, hasFields = normalizeSexpOutput(outputStr)
	}

	return Entry{
		Name:       pending.Name,
		Input:      input,
		Output:     output,
		HasFields:  hasFields,
		Attributes: pending.Attributes,
	}, nil
}
