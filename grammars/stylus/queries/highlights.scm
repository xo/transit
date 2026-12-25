; The highlights of the small Stylus grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a line as a list of items, so the patterns find the
; parts of a line from the order of the items. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

[
  (tag_name)
  (nesting_selector)
  (universal_selector)
  (root_reference)
] @tag

(class_selector) @type

(id_selector) @constant

(attribute_name) @attribute

[
  (pseudo_class)
  (pseudo_element)
] @attribute

(attribute_selector
  (identifier) @string)

(string) @string

(color) @string.special

(number) @number

(unit) @type

(boolean) @boolean

(null) @constant.builtin

(variable) @variable

(member) @variable.member

(interpolation) @variable.special

(important) @keyword.modifier

[
  (operator)
  (assignment_operator)
] @operator

[
  ","
  ":"
  ";"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(keyword) @keyword

(keyword
  [
    "if"
    "else"
    "unless"
  ]) @keyword.conditional

(keyword
  "for") @keyword.repeat

(keyword
  "return") @keyword.return

(keyword
  [
    "in"
    "is"
    "isnt"
    "not"
    "and"
    "or"
    "defined"
  ]) @keyword.operator

(call
  name: (identifier) @function.call)

; A mixin or a function at the start of a line.
(line
  .
  (call
    name: (identifier) @function))

(block_mixin) @function

; The property of a declaration comes first, and a value comes after it.
(line
  .
  (identifier) @property
  .
  (_))

(line
  .
  (identifier) @property
  .
  ":")

; The end of a name with an interpolation, as in border-{side}-radius.
(line
  .
  (identifier)
  .
  (interpolation)
  .
  (identifier) @property)

(line
  .
  (interpolation)
  .
  (identifier) @property)

; A name before an operator is a variable, as in width = 10px.
(line
  .
  (identifier) @variable
  .
  [
    (assignment_operator)
    (operator)
    (member)
  ])

; The selectors of a keyframe.
(line
  .
  (identifier) @keyword
  .
  (#any-of? @keyword "from" "to"))

; The variable of a loop, as in for i in 1..5.
(line
  (keyword
    "for")
  .
  (identifier) @variable)

; The value of a property, such as @width, and the at-rules.
(at_keyword) @variable.member

((at_keyword) @keyword
  (#match? @keyword "^@(-[a-z]+-)?(media|supports|keyframes|font-face|page|charset|namespace|viewport|document|layer|container|property|block|css|extends?|scope)$"))

((at_keyword) @keyword.import
  (#any-of? @keyword.import "@import" "@require"))
