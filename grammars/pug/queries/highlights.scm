; The highlights of the small Pug grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; A keyword of a condition or a loop holds an anonymous node with the name
; of the keyword, such as "if". When two patterns capture one node, the last
; one counts.

(comment) @comment

(doctype_value) @constant

(tag_name) @tag

(class) @type

(id) @constant

(attribute_name) @attribute

(string) @string

(escape_sequence) @string.escape

(filter_name) @function.macro

(path) @string.special.path

(block_name) @label

(mixin_definition
  (mixin_name) @function)

(mixin_call
  (mixin_name) @function.call)

(and_attributes
  "&attributes" @function.builtin)

[
  "="
  "+"
] @operator

[
  ","
  ":"
  "."
  "/"
] @punctuation.delimiter

[
  "("
  ")"
] @punctuation.bracket

[
  "#{"
  "!{"
  "#["
  "]"
  "|"
  "-"
] @punctuation.special

(interpolation
  "}" @punctuation.special)

(keyword) @keyword

(import_statement
  (keyword) @keyword.import)

(mixin_definition
  (keyword) @keyword.function)

(keyword
  [
    "if"
    "unless"
    "else"
    "else if"
    "case"
    "when"
    "default"
  ] @keyword.conditional)

(keyword
  [
    "each"
    "for"
    "while"
  ] @keyword.repeat)
