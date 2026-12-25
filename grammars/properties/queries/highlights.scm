; The highlights of the Java properties grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt. When two patterns
; capture one node, the last one counts, so a pattern for a place comes
; after the pattern for the node.

(comment) @comment

(key) @property

(value) @string

((value) @number
  (#match? @number "^[+-]?[0-9]+(\\.[0-9]+)?$"))

((value) @boolean
  (#match? @boolean "^([Tt]rue|[Ff]alse|TRUE|FALSE)$"))

(escape_sequence) @string.escape

(placeholder) @variable

(line_continuation) @punctuation.special

[
  "="
  ":"
] @operator
