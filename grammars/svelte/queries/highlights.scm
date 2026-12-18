; The highlights of the small Svelte grammar. xo wrote this file (D145). It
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

(block_start
  (keyword) @keyword.control)

(block_branch
  (keyword) @keyword.control)

(block_end
  (keyword) @keyword.control)

(special_tag
  (keyword) @keyword)

[
  "{#"
  "{:"
  "{/"
  "{@"
] @punctuation.special

(expression
  [
    "{"
    "}"
  ] @punctuation.special)

[
  (block_start
    "}" @punctuation.special)
  (block_branch
    "}" @punctuation.special)
  (block_end
    "}" @punctuation.special)
  (special_tag
    "}" @punctuation.special)
]

"=" @operator

"|" @punctuation.delimiter

[
  "<"
  ">"
  "</"
  "/>"
] @punctuation.bracket
