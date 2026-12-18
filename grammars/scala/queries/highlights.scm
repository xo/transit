; The highlights of the small Scala grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; definition from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "def")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

[
  (string)
  (interpolated_string)
] @string

(escape_sequence) @string.escape

(character) @character

(symbol) @string.special.symbol

(number) @number

(boolean) @boolean

(null) @constant.builtin

(operator) @operator

(annotation) @attribute

[
  ","
  ";"
  ":"
  "."
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(interpolation
  [
    "$"
    "${"
    "}"
  ] @punctuation.special)

(identifier) @variable

; A name that starts with a capital letter is a type or an object.
((identifier) @type
  (#match? @type "^[A-Z]"))

; The soft keywords of Scala 3, which a program can also use as names.
((identifier) @keyword
  (#any-of? @keyword
    "as" "derives" "end" "erased" "extension" "infix" "inline" "opaque"
    "open" "transparent" "using"))

(keyword) @keyword

(keyword
  [
    "this"
    "super"
  ]) @variable.builtin

(keyword
  "def") @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "if"
    "then"
    "else"
    "match"
    "case"
  ]) @keyword.conditional

(keyword
  [
    "do"
    "for"
    "while"
    "yield"
  ]) @keyword.repeat

(keyword
  [
    "try"
    "catch"
    "finally"
    "throw"
  ]) @keyword.exception

(keyword
  [
    "import"
    "export"
    "package"
  ]) @keyword.import

(keyword
  [
    "class"
    "enum"
    "object"
    "trait"
    "type"
  ]) @keyword.type

(keyword
  "new") @keyword.operator

(keyword
  [
    "abstract"
    "final"
    "implicit"
    "lazy"
    "override"
    "private"
    "protected"
    "sealed"
  ]) @keyword.modifier

; The calls, the methods and the members.
(call
  name: (identifier) @function.call)

(interpolated_string
  interpolator: (identifier) @function.call)

(selection
  (identifier) @variable.member)

(selection
  (call
    name: (identifier) @function.method.call))

; A type after a colon, as in x: Int, and the types in brackets, as in
; List[Int].
(_
  ":"
  .
  (identifier) @type)

(array
  (element
    (identifier) @type))

; A parameter: the first name of a part of a group, with a colon after it.
(list
  (element
    .
    (identifier) @variable.parameter
    .
    ":"))

(call
  (element
    .
    (identifier) @variable.parameter
    .
    ":"))

; The name of a method, as in def f(x: Int) or def g: Int.
((keyword
  "def")
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

; The name of a type that a definition makes, as in class Point(x: Int) or
; trait Show[A].
((keyword
  [
    "class"
    "enum"
    "object"
    "trait"
    "type"
  ])
  .
  [
    (call
      name: (identifier) @type)
    (identifier) @type
  ])

; The name of a package.
((keyword
  "package")
  .
  (identifier) @module)
