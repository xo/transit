; The highlights of the small CSS grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt. When two patterns
; capture one node, the last one counts.

(comment) @comment

(tag_name) @tag

(nesting_selector) @tag

(universal_selector) @tag

; The selectors of a keyframe.
(selectors
  (tag_name) @keyword
  (#match? @keyword "^(from|to)$"))

(class_selector
  (class_name) @type)

(id_selector) @constant

(attribute_name) @attribute

(pseudo_class_selector
  (class_name) @attribute)

(pseudo_element_selector
  (tag_name) @attribute)

(property_name) @property

(attribute_selector
  (plain_value) @string)

; A custom property, such as --main-color.
((property_name) @variable
  (#match? @variable "^--"))

((plain_value) @variable
  (#match? @variable "^--"))

(function_name) @function

(at_keyword) @keyword

; The logic of a media query.
(at_rule
  (plain_value) @keyword.operator
  (#match? @keyword.operator "^(and|or|not|only)$"))

(parenthesized_value
  (plain_value) @keyword.operator
  (#match? @keyword.operator "^(and|or|not|only)$"))

(important) @keyword.modifier

(string_value) @string

(color_value) @string.special

(number_value) @number

(unit) @type

; The name of a feature in a query, as in (min-width: 600px).
(parenthesized_value
  .
  (plain_value) @property
  .
  ":")

[
  "~"
  ">"
  "+"
  "-"
  "*"
  "/"
  "="
  "^="
  "|="
  "~="
  "$="
  "*="
  "||"
  "<"
  "<="
  ">="
] @operator

[
  ","
  "."
  ":"
  "::"
  ";"
] @punctuation.delimiter

[
  "{"
  "}"
  "("
  ")"
  "["
  "]"
] @punctuation.bracket
