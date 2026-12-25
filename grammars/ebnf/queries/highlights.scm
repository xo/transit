; The highlights of the small EBNF grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; rule from the order of the items. When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

(string) @string

(char_set) @string.regexp

(char_code) @string.escape

(special) @string.special

(constraint) @attribute

(number) @number

(operator) @operator

(definition) @operator

[
  ","
  ";"
  "."
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

[
  (name)
  (nonterminal)
] @variable

; The name of a token is in capitals in many grammars, as in IDENT.
((name) @constant
  (#match? @constant "^[A-Z][A-Z0-9_-]+$"))

; The name that a rule defines, as in digit = "0" or in Digit ::= [0-9].
([
  (name)
  (nonterminal)
] @function
  .
  (definition))

; The number of a rule in a recommendation of W3C, as in [1] document ::= a
; or in [4a] NameChar ::= b.
(grammar
  "["
  .
  (number) @label
  .
  "]")

(grammar
  "["
  .
  (number) @label
  .
  (name) @label
  .
  "]")
