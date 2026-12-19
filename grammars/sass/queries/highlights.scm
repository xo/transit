; The highlights of the small Sass grammar. xo wrote this file (D145). It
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

(placeholder) @type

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

(variable) @variable

(function_name) @function

(module) @module

(at_keyword) @keyword

; A mixin in the short form, as in +reset or =reset.
(mixin) @function

; The name of a mixin, as in @include reset or @mixin reset.
(at_rule
  (at_keyword) @keyword
  .
  (plain_value) @function
  (#match? @keyword "^@(include|mixin|function)$"))

(at_rule
  (at_keyword) @keyword
  .
  (call_expression
    (function_name) @function)
  (#match? @keyword "^@(include|mixin|function)$"))

; The words of a prelude, such as in of @each and through of @for.
(at_rule
  (plain_value) @keyword
  (#match? @keyword "^(if|in|from|through|to|as|with|show|hide)$"))

; The logic of a condition or of a media query.
(at_rule
  (plain_value) @keyword.operator
  (#match? @keyword.operator "^(and|or|not|only)$"))

(parenthesized_value
  (plain_value) @keyword.operator
  (#match? @keyword.operator "^(and|or|not|only)$"))

(important) @keyword.modifier

(flag) @keyword.modifier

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

(interpolation
  [
    "#{"
    "}"
  ] @punctuation.special)

[
  "~"
  ">"
  "+"
  "-"
  "*"
  "/"
  "%"
  "="
  "=="
  "!="
  "^="
  "|="
  "~="
  "$="
  "*="
  "<"
  "<="
  ">="
  "..."
] @operator

[
  ","
  "."
  ":"
  "::"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
] @punctuation.bracket
