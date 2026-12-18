; The highlights of the small JSON grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt. When two patterns
; capture one node, the last one counts, so the pattern for a key comes
; after the pattern for a string.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(number) @number

[
  (true)
  (false)
] @boolean

(null) @constant.builtin

(identifier) @variable

(pair
  key: (_) @string.special.key)

[
  ","
  ":"
] @punctuation.delimiter

[
  "{"
  "}"
  "["
  "]"
] @punctuation.bracket
