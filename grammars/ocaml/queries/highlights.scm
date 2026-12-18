; The highlights of the small OCaml grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; definition from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "let")
; finds one keyword. A node operator holds an anonymous node for each
; reserved operator, such as "->". When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

; A comment of the documentation, as in (** text *).
((comment) @comment.documentation
  (#match? @comment.documentation "^\\(\\*\\*[^*)]"))

[
  (string)
  (quoted_string)
] @string

(escape_sequence) @string.escape

(char) @character

(number) @number

((number) @number.float
  (#match? @number.float "^[0-9][0-9_]*[.eE]|^0[xX].*[.pP]"))

(boolean) @boolean

(operator) @operator

[
  ","
  ";"
  ";;"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(attribute
  "]" @punctuation.bracket)

(extension
  "]" @punctuation.bracket)

(identifier) @variable

((identifier) @character.special
  (#eq? @character.special "_"))

((identifier) @function.builtin
  (#any-of? @function.builtin
    "failwith" "ignore" "invalid_arg" "not" "raise" "raise_notrace" "ref"))

(constructor) @constructor

(tag) @constructor

(type_variable) @type.parameter

(label) @label

(qualified
  (module) @module)

(attribute_name) @attribute

(keyword) @keyword

(keyword
  [
    "fun"
    "function"
  ]) @keyword.function

(keyword
  [
    "else"
    "if"
    "match"
    "then"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "do"
    "done"
    "downto"
    "for"
    "to"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "include"
    "open"
  ]) @keyword.import

(keyword
  [
    "exception"
    "try"
  ]) @keyword.exception

(keyword
  [
    "asr"
    "land"
    "lor"
    "lsl"
    "lsr"
    "lxor"
    "mod"
    "or"
  ]) @keyword.operator

(keyword
  [
    "mutable"
    "private"
    "virtual"
  ]) @keyword.modifier

; The name of a module, as in module M = or open Printf.
(source_file
  (keyword
    [
      "include"
      "module"
      "open"
    ])
  .
  [
    (constructor) @module
    (qualified) @module
  ])

(source_file
  (keyword
    "module")
  .
  (keyword
    [
      "rec"
      "type"
    ])
  .
  (constructor) @module)

; The name of a type, as in type t or type 'a tree.
(source_file
  (keyword
    "type")
  .
  (identifier) @type)

(source_file
  (keyword
    "type")
  .
  [
    (type_variable)
    (list)
  ]
  .
  (identifier) @type)

; The type after a colon, as in (x : int) or val f : t.
(source_file
  (identifier)
  .
  (operator
    ":")
  .
  (identifier) @type)

(element
  (identifier)
  .
  (operator
    ":")
  .
  (identifier) @type)

; The name of a function, as in let f x = or let rec f ~x =.
(source_file
  (keyword
    "let")
  .
  (identifier) @function
  .
  [
    (identifier)
    (label)
    (list)
    (keyword
      "function")
  ])

(source_file
  (keyword
    "let")
  .
  (keyword
    "rec")
  .
  (identifier) @function)

(source_file
  (keyword
    [
      "external"
      "val"
    ])
  .
  (identifier) @function)

; The parameters of a function, as in fun x ->.
(source_file
  (keyword
    "fun")
  .
  (identifier) @variable.parameter)
