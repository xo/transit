; The highlights of the small KDL grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so a pattern for
; a place comes after the pattern for the node.

(comment) @comment

(string) @string

; A name with no quotes is a string in KDL 2.
(identifier) @string

(escape_sequence) @string.escape

(line_continuation) @punctuation.special

(number) @number

(boolean) @boolean

(null) @constant.builtin

"=" @operator

";" @punctuation.delimiter

[
  "("
  ")"
  "{"
  "}"
] @punctuation.bracket

(type
  [
    (identifier)
    (string)
  ] @type)

(node
  name: (_) @tag)

(property
  name: (_) @property)

; The sign /- and the thing after it are a comment. The entries of a node
; after the sign are a comment too, but the nodes in its children keep their
; colors.
(slashdash
  "/-" @comment)

(slashdash
  [
    (boolean)
    (identifier)
    (null)
    (number)
    (string)
  ] @comment)

(slashdash
  (property
    name: (_) @comment
    "=" @comment
    value: (_) @comment))

(slashdash
  (node
    name: (_) @comment))

(slashdash
  (node
    [
      (boolean)
      (identifier)
      (null)
      (number)
      (string)
    ] @comment))

(slashdash
  (node
    (property
      name: (_) @comment
      "=" @comment
      value: (_) @comment)))
