; The highlights of the small Haml grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.

(comment) @comment

(html_comment) @comment

(doctype) @constant

(tag_name) @tag

(class) @type

(id) @constant

(attribute_name) @attribute

(string) @string

(escape_sequence) @string.escape

(filter_name) @function.macro

(white_space_modifier) @operator

"=" @operator

[
  ":"
  "/"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
] @punctuation.bracket

(hash_attributes
  "}" @punctuation.bracket)

[
  "-"
  "#{"
] @punctuation.special

(interpolation
  "}" @punctuation.special)
