package postgres

import (
	"bytes"

	"github.com/xo/transit"
)

// This file holds the replacer of the quoted bodies (D165). It ports no
// upstream file.

// Replacer is a replacer for the option WithReplacer of the package
// inject. It makes single the doubled quotes of the body of a function or of
// a DO block in single quotes, so that the layer of the body reads the text
// that PostgreSQL runs.
//
// The injection query of the grammar gives the text between the quotes of
// such a body to another grammar, such as plpgsql (D153). In the body, each
// quote is doubled, as in this DO block:
//
//	DO 'BEGIN RAISE NOTICE ''hi''; END'
//
// Without a replacer, plpgsql reads the string of RAISE as two empty
// strings and a name. Replacer replaces each run of 2k quotes in the body
// with k quotes and k spaces, so the layer of plpgsql reads this text:
//
//	BEGIN RAISE NOTICE ' hi' ; END
//
// Four quotes become two quotes and two spaces, which is a quote in a
// string of the body. The text keeps its length, so every offset of the
// layer stays the same.
//
// Replacer returns false for every other node, for a body with no quote
// between its quotes, and for a body that starts with a prefix, such as
// E'...', which the injection query does not give to another grammar.
func Replacer(_ string, n transit.Node, src []byte) ([]byte, bool) {
	if n.Language() != Language() || n.KindID() != SymString {
		return nil, false
	}
	if p, ok := n.Parent(); !ok || p.KindID() != SymFunctionBody {
		return nil, false
	}
	text := src[n.StartByte():n.EndByte()]
	if len(text) < 2 || text[0] != '\'' || !bytes.Contains(text[1:len(text)-1], []byte{'\''}) {
		return nil, false
	}
	out := make([]byte, len(text))
	copy(out, text)
	for i := 1; i < len(text)-1; {
		if text[i] != '\'' {
			i++
			continue
		}
		j := i
		for j < len(text)-1 && text[j] == '\'' {
			j++
		}
		for k := i + (j-i)/2; k < j; k++ {
			out[k] = ' '
		}
		i = j
	}
	return out, true
}
