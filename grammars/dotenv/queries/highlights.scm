; The highlights of the dotenv grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt. When two patterns capture
; one node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(keyword) @keyword

(variable
  (name) @variable)

(value) @string

((value) @number
  (#match? @number "^[+-]?[0-9]+(\\.[0-9]+)?$"))

((value) @boolean
  (#match? @boolean "^(true|false|TRUE|FALSE|True|False)$"))

[
  (string)
  (raw_string)
] @string

(escape_sequence) @string.escape

(expansion) @variable

"=" @operator
