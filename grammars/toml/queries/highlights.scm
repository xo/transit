; The highlights of the TOML grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt. When two patterns capture
; one node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(integer) @number

(float) @number.float

(boolean) @boolean

[
  (offset_date_time)
  (local_date_time)
  (local_date)
  (local_time)
] @string.special

"=" @operator

[
  ","
  "."
] @punctuation.delimiter

[
  "["
  "]"
  "[["
  "]]"
  "{"
  "}"
] @punctuation.bracket

; A key of a pair.
[
  (bare_key)
  (quoted_key)
] @property

; The name of a table in its header.
(table
  [
    (bare_key)
    (quoted_key)
  ] @type)

(table
  (dotted_key
    [
      (bare_key)
      (quoted_key)
    ] @type))

(table_array_element
  [
    (bare_key)
    (quoted_key)
  ] @type)

(table_array_element
  (dotted_key
    [
      (bare_key)
      (quoted_key)
    ] @type))
