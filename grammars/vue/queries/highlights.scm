; The highlights of the small Vue grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.

(comment) @comment

(tag_name) @tag

(attribute_name) @attribute

(attribute_value) @string

(quoted_attribute_value) @string

(directive_name) @keyword

(directive_argument) @attribute

(directive_modifier) @keyword.modifier

(entity) @character.special

(interpolation
  [
    "{{"
    "}}"
  ] @punctuation.special)

"=" @operator

"." @punctuation.delimiter

(directive_attribute
  ":" @punctuation.delimiter)

[
  "<"
  ">"
  "</"
  "/>"
] @punctuation.bracket
