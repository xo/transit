; The highlights of the small CoffeeScript grammar. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "class")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(interpolation
  [
    "#{"
    "}"
  ] @punctuation.special)

(regex) @string.regexp

(javascript) @embedded

(number) @number

((number) @number.float
  (#match? @number.float "[.eE]"))

[
  (operator)
  (arrow)
] @operator

[
  ","
  ";"
  ":"
  "."
  "?."
  "::"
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

; A name in the style of a class, as in Animal.
((identifier) @type
  (#match? @type "^[A-Z][A-Za-z0-9_$]*[a-z][A-Za-z0-9_$]*$"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_$]+$"))

((identifier) @boolean
  (#any-of? @boolean "true" "false" "yes" "no" "on" "off"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "null" "undefined" "NaN" "Infinity"))

(property) @variable.member

(key) @property

(keyword) @keyword

(keyword
  [
    "this"
    "super"
  ]) @variable.builtin

(keyword
  [
    "return"
    "yield"
  ]) @keyword.return

(keyword
  [
    "else"
    "if"
    "switch"
    "then"
    "unless"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "by"
    "continue"
    "for"
    "loop"
    "own"
    "until"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "catch"
    "finally"
    "throw"
    "try"
  ]) @keyword.exception

(keyword
  [
    "export"
    "from"
    "import"
  ]) @keyword.import

(keyword
  [
    "and"
    "delete"
    "in"
    "instanceof"
    "is"
    "isnt"
    "new"
    "not"
    "of"
    "or"
    "typeof"
  ]) @keyword.operator

(keyword
  [
    "class"
    "extends"
  ]) @keyword.type

(keyword
  "await") @keyword.coroutine

(keyword
  "debugger") @keyword.debug

(call
  name: (identifier) @function.call)

(call
  name: (property) @function.method.call)

(member
  (identifier) @variable.member)

(member
  (call
    name: (identifier) @function.method.call))

; A call with no parentheses, as in console.log x or print key. The
; patterns have no parent node, because a pattern with the parent element
; takes ten times as long to compile.
((identifier) @function.call
  .
  [
    (identifier)
    (number)
    (string)
    (property)
    (key)
  ])

((member
  (identifier) @function.method.call)
  .
  [
    (identifier)
    (number)
    (string)
    (property)
    (key)
  ])

; The name of a class, as in class Animal extends Base.
((keyword
  [
    "class"
    "extends"
  ])
  .
  (identifier) @type)

; The name of a function, as in square = (x) -> or move: (x) ->.
((identifier) @function
  .
  (operator)
  .
  (list)?
  .
  (arrow))

((key) @function
  .
  (list)?
  .
  (arrow))

; The parameters of a function, as in (a, b = 1, @c) ->.
((list
  (element
    .
    [
      (identifier) @variable.parameter
      (property) @variable.parameter
    ]))
  .
  (arrow))
