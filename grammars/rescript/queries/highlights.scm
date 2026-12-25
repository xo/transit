; The highlights of the small ReScript grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "let") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

; A comment of the documentation, as in /** Returns the name. */.
((comment) @comment.documentation
  (#match? @comment.documentation "^/[*][*]"))

[
  (string)
  (template_string)
] @string

(escape_sequence) @string.escape

(template_substitution
  [
    "${"
    "}"
  ] @punctuation.special)

(char) @character

(regex) @string.regexp

(number) @number

(boolean) @boolean

(operator) @operator

(operator
  ":") @punctuation.delimiter

[
  ","
  ";"
  "."
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
] @punctuation.bracket

(block
  [
    "{"
    "}"
  ] @punctuation.bracket)

(decorator) @attribute

(extension) @function.macro

(type_variable) @type.parameter

(variant) @string.special.symbol

(label) @variable.parameter

(identifier) @variable

((identifier) @character.special
  (#eq? @character.special "_"))

((identifier) @type.builtin
  (#any-of? @type.builtin
    "array" "bigint" "bool" "char" "dict" "exn" "float" "int" "option"
    "promise" "result" "string" "unit" "unknown"))

(constructor) @constructor

(qualified
  (module) @module)

(keyword) @keyword

(keyword
  [
    "async"
    "await"
  ]) @keyword.coroutine

(keyword
  [
    "else"
    "if"
    "switch"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "downto"
    "for"
    "in"
    "to"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "catch"
    "exception"
    "try"
  ]) @keyword.exception

(keyword
  [
    "include"
    "open"
  ]) @keyword.import

(keyword
  [
    "constraint"
    "module"
    "type"
  ]) @keyword.type

(keyword
  [
    "mutable"
    "private"
    "rec"
  ]) @keyword.modifier

(member
  (identifier) @property)

(call
  name: (identifier) @function.call)

(call
  name: (qualified
    (identifier) @function.call))

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin "ignore" "raise" "ref" "throw"))

; A function after the pipe with no parentheses, as in x->Array.length.
((operator
  "->")
  .
  [
    (identifier) @function.call
    (qualified
      (identifier) @function.call)
  ])

; The key of a record, as in {name: "x"}, and a field of a record type, as
; in {name: string, age?: int}.
(block
  (element
    .
    (identifier) @property
    .
    (operator
      ":")))

(block
  (element
    .
    (identifier) @property
    .
    (operator
      "?")
    .
    (operator
      ":")))

((keyword
  "mutable")
  .
  (identifier) @property)

; A parameter with a type, as in (x: int) => x, and its type.
(list
  (element
    .
    (identifier) @variable.parameter
    .
    (operator
      ":")))

(list
  (element
    .
    (_)
    .
    (operator
      ":")
    .
    (identifier) @type)
  (#not-any-of? @type
    "array" "bigint" "bool" "char" "dict" "exn" "float" "int" "option"
    "promise" "result" "string" "unit" "unknown"))

; The parameter of a function with no parentheses, as in x => x + 1.
((identifier) @variable.parameter
  .
  (operator
    "=>")
  (#not-eq? @variable.parameter "_"))

; The name of a value, as in let x = 1 or external parse: string => t.
((keyword
  "external")
  .
  (identifier) @function)

; The name of a function, as in let f = x => x, let f = (x) => x or
; let f = async () => x.
((keyword
  "let")
  .
  (identifier) @function
  .
  (operator
    "=")
  .
  (identifier)
  .
  (operator
    "=>"))

((keyword
  "let")
  .
  (identifier) @function
  .
  (operator
    "=")
  .
  (list)
  .
  (operator
    [
      ":"
      "=>"
    ]))

((keyword
  "let")
  .
  (identifier) @function
  .
  (operator
    "=")
  .
  (keyword
    "async"))

((keyword
  "rec")
  .
  (identifier) @function
  .
  (operator
    "=")
  .
  [
    (identifier)
    (list)
    (keyword)
  ])

; The name of a type, as in type t = int or type rec tree<'a>.
((keyword
  "type")
  .
  (identifier) @type.definition)

((keyword
  "type")
  .
  (keyword
    "rec")
  .
  (identifier) @type.definition)

; The name of a module, as in module User = or open Belt.
((keyword
  [
    "include"
    "module"
    "open"
  ])
  .
  [
    (constructor) @module
    (qualified
      (constructor) @module)
  ])

((keyword
  "module")
  .
  (keyword
    "type")
  .
  (constructor) @module)

; JSX.
(tag_name) @tag

(attribute_name) @tag.attribute

(jsx_opening_tag
  [
    "<"
    "<>"
    ">"
    "/>"
  ] @tag.delimiter)

(jsx_closing_tag
  [
    "</"
    ">"
  ] @tag.delimiter)
