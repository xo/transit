; The highlights of the small Astro grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.

(comment) @comment

(frontmatter
  "---" @punctuation.special)

(doctype) @constant

(doctype
  (keyword) @keyword)

(tag_name) @tag

(attribute_name) @attribute

(attribute_value) @string

(quoted_attribute_value) @string

(template_string) @string

(directive_name) @keyword

(directive_argument) @attribute

(entity) @character.special

(expression
  [
    "{"
    "}"
  ] @punctuation.special)

"=" @operator

[
  "<"
  ">"
  "</"
  "/>"
] @punctuation.bracket
