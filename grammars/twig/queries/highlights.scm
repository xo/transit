; The highlights of the small Twig grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items in a tag, so the patterns find the parts
; of a statement from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "for") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

(verbatim_block) @string.special

[
  "{{"
  "{{-"
  "{{~"
  "}}"
  "-}}"
  "~}}"
  "{%"
  "{%-"
  "{%~"
  "%}"
  "-%}"
  "~%}"
] @punctuation.special

(string) @string

(escape_sequence) @string.escape

(interpolation
  [
    "#{"
    "}"
  ] @punctuation.special)

(number) @number

(operator) @operator

[
  ","
  ":"
  "."
  "?."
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
  (#any-of? @boolean "true" "false" "TRUE" "FALSE"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "null" "none" "NULL" "NONE"))

((identifier) @variable.builtin
  (#any-of? @variable.builtin "loop" "_self" "_context" "_charset"))

(keyword) @keyword

(keyword
  [
    "if"
    "elseif"
    "else"
    "endif"
  ]) @keyword.conditional

(keyword
  [
    "for"
    "endfor"
  ]) @keyword.repeat

(keyword
  [
    "and"
    "or"
    "not"
    "in"
    "is"
    "matches"
    "starts"
    "ends"
    "b-and"
    "b-or"
    "b-xor"
  ]) @keyword.operator

(keyword
  [
    "extends"
    "include"
    "import"
    "from"
    "use"
    "embed"
    "endembed"
  ]) @keyword.import

(keyword
  [
    "macro"
    "endmacro"
  ]) @keyword.function

; The first name of a statement that is not a keyword is a tag, such as the
; tag of an extension.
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

; A key of a hash, as in { name: "x" }.
(hash
  (element
    .
    (identifier) @property
    .
    ":"))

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

; A test, as in x is defined or x is not null.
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
