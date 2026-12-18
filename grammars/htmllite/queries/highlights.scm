; The highlights of the small HTML grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.

(comment) @comment

(doctype) @constant

(doctype
  "DOCTYPE" @keyword)

(tag_name) @tag

(attribute_name) @attribute

(attribute_value) @string

(quoted_attribute_value) @string

(entity) @character.special

"=" @operator

[
  "<"
  ">"
  "</"
  "/>"
  "<!"
] @punctuation.bracket
