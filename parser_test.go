package transit

import (
	"context"
	"errors"
	"strings"
	"testing"
)

// The test module tests the parser on the fixture grammars. These tests
// hold the checks of the input and of a log line, which need no grammar.

func TestParserInputChecks(t *testing.T) {
	ctx := context.Background()
	in := &stringInput{text: []byte("a")}
	decode := func(b []byte) (rune, int) {
		return rune(b[0]), 1
	}

	p := NewParser()
	if _, err := p.ParseCustomEncoding(ctx, in, decode, nil); !errors.Is(err, ErrNoLanguage) {
		t.Errorf("ParseCustomEncoding with no language = %v, want %v", err, ErrNoLanguage)
	}

	// The test language has no lex function, so SetLanguage refuses it. The
	// checks of the input come before the parser lexes.
	p.language = testLanguage(15)
	tests := []struct {
		name  string
		parse func() (*Tree, error)
	}{
		{"ParseCustomEncoding with no decode", func() (*Tree, error) {
			return p.ParseCustomEncoding(ctx, in, nil, nil)
		}},
		{"ParseCustomEncoding with no input", func() (*Tree, error) {
			return p.ParseCustomEncoding(ctx, nil, decode, nil)
		}},
		{"ParseInput with the custom encoding", func() (*Tree, error) {
			return p.ParseInput(ctx, in, encodingCustom, nil)
		}},
		{"ParseInput with an unknown encoding", func() (*Tree, error) {
			return p.ParseInput(ctx, in, Encoding(-1), nil)
		}},
	}
	for _, test := range tests {
		if _, err := test.parse(); !errors.Is(err, ErrInvalidInput) {
			t.Errorf("%s = %v, want %v", test.name, err, ErrInvalidInput)
		}
	}
}

func TestParserLogLookaheadFitsTheBuffer(t *testing.T) {
	p := NewParser()
	var got string
	p.SetLogger(func(_ LogType, msg string) { got = msg })

	// "lexed_lookahead sym:" has 20 bytes, so 501 tabs need 1,022 more, and
	// the last tab and the NUL do not fit. The size fills the last byte.
	p.logLookahead(strings.Repeat("\t", 502), 7)
	want := "lexed_lookahead sym:" + strings.Repeat(`\t`, 501) + ","
	if got != want {
		t.Errorf("the message has %d bytes and ends with %q, want %d bytes", len(got), got[max(len(got)-8, 0):], len(want))
	}

	// a character that fits with its escape is written
	p.logLookahead("a\nb", 3)
	if want := `lexed_lookahead sym:a\nb, size:3`; got != want {
		t.Errorf("the message is %q, want %q", got, want)
	}
}
