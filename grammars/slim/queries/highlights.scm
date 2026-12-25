; The highlights of the small Slim grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.

(comment) @comment

(html_comment) @comment

(keyword) @keyword

(doctype_value) @constant

(tag_name) @tag

(class) @type

(id) @constant

(attribute_name) @attribute

(string) @string

(escape_sequence) @string.escape

(engine_name) @function.macro

(white_space_modifier) @operator

[
  "="
  "*"
] @operator

":" @punctuation.delimiter

(element
  "/" @punctuation.delimiter)

[
  "("
  ")"
  "["
  "]"
  "{"
] @punctuation.bracket

(attributes
  "}" @punctuation.bracket)

[
  "-"
  "|"
  "#{"
] @punctuation.special

(verbatim_text
  "'" @punctuation.special)

(interpolation
  "}" @punctuation.special)
