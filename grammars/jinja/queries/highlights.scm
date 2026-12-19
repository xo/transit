; The highlights of the small Jinja grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items in a tag, so the patterns find the parts
; of a statement from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "for") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

(raw_block) @string.special

[
  "{{"
  "{{-"
  "{{+"
  "}}"
  "-}}"
  "+}}"
  "{%"
  "{%-"
  "{%+"
  "%}"
  "-%}"
  "+%}"
] @punctuation.special

(string) @string

(number) @number

(operator) @operator

[
  ","
  ":"
  "."
  "|"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(identifier) @variable

((identifier) @boolean
  (#any-of? @boolean "true" "false" "True" "False"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "none" "None"))

((identifier) @variable.builtin
  (#any-of? @variable.builtin "loop" "self" "super" "varargs" "kwargs"))

(keyword) @keyword

(keyword
  [
    "if"
    "elif"
    "else"
    "endif"
  ]) @keyword.conditional

(keyword
  [
    "for"
    "endfor"
    "break"
    "continue"
    "recursive"
  ]) @keyword.repeat

(keyword
  [
    "and"
    "or"
    "not"
    "in"
    "is"
  ]) @keyword.operator

(keyword
  [
    "extends"
    "include"
    "import"
    "from"
  ]) @keyword.import

(keyword
  [
    "macro"
    "endmacro"
    "call"
    "endcall"
  ]) @keyword.function

; The first name of a statement that is not a keyword is a tag, such as url
; or load of Django.
(statement
  .
  (identifier) @keyword)

(call
  name: (identifier) @function.call)

(attribute
  (identifier) @variable.member)

(attribute
  (call
    name: (identifier) @function.method.call))

(filter
  (identifier) @function)

(filter
  (call
    name: (identifier) @function))

; The name of a macro, as in {% macro input(name) %}.
(statement
  (keyword
    "macro")
  .
  (call
    name: (identifier) @function))

; The name of a block, as in {% block content %}.
(statement
  (keyword
    [
      "block"
      "endblock"
    ])
  .
  (identifier) @label)

; A test, as in x is defined or x is not none.
(statement
  (keyword
    "is")
  .
  (identifier) @function)

(expression
  (keyword
    "is")
  .
  (identifier) @function)
