; The highlights of the YAML grammar. xo wrote this file (D145). It uses only
; the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so the pattern for
; a key comes after the patterns for the scalars.

(comment) @comment

(directive) @keyword.directive

[
  (document_start)
  (document_end)
] @punctuation.special

[
  (plain_scalar)
  (single_quoted_scalar)
  (double_quoted_scalar)
] @string

(escape_sequence) @string.escape

(block_indicator) @punctuation.special

(block_content) @string

(integer) @number

(float) @number.float

(boolean) @boolean

(null) @constant.builtin

(anchor) @label

(alias) @label

(tag) @type

(key
  [
    (plain_scalar)
    (single_quoted_scalar)
    (double_quoted_scalar)
    (integer)
    (float)
    (boolean)
    (null)
  ] @property)

[
  "-"
  "?"
  ":"
  ","
] @punctuation.delimiter

[
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket
