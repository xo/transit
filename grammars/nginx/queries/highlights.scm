; The highlights of the nginx grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt. When two patterns capture
; one node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(directive_name) @keyword

(string) @string

(escape_sequence) @string.escape

(regex) @string.regexp

(variable) @variable

(number) @number

(operator) @operator

((text) @boolean
  (#match? @boolean "^(on|off)$"))

";" @punctuation.delimiter

[
  "{"
  "}"
  "("
  ")"
] @punctuation.bracket
