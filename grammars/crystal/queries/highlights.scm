; The highlights of the small Crystal grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "def")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

[
  (string)
  (command)
] @string

(character) @character

(escape_sequence) @string.escape

(interpolation
  [
    "#{"
    "}"
  ] @punctuation.special)

[
  (symbol)
  (hash_key)
] @string.special.symbol

(regex) @string.regexp

(number) @number

((number) @number.float
  (#match? @number.float "[.eEf]"))

[
  (nil)
  (true)
  (false)
] @constant.builtin

(self) @variable.builtin

[
  (instance_variable)
  (class_variable)
] @variable.member

(global_variable) @variable.builtin

(operator) @operator

[
  ","
  ";"
  ":"
  "."
  "&."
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

(block_parameters
  "|" @punctuation.bracket)

[
  "{{"
  "}}"
  "{%"
  "%}"
] @punctuation.special

(identifier) @variable

(constant) @type

; A constant in capitals.
((constant) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

(keyword) @keyword

(keyword
  [
    "def"
    "fun"
    "macro"
  ]) @keyword.function

(keyword
  [
    "return"
    "yield"
  ]) @keyword.return

(keyword
  [
    "case"
    "else"
    "elsif"
    "if"
    "then"
    "unless"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "for"
    "next"
    "until"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "begin"
    "ensure"
    "rescue"
  ]) @keyword.exception

(keyword
  [
    "require"
    "include"
    "extend"
  ]) @keyword.import

(keyword
  [
    "abstract"
    "private"
    "protected"
  ]) @keyword.modifier

(keyword
  [
    "annotation"
    "class"
    "enum"
    "lib"
    "module"
    "struct"
    "union"
  ]) @keyword.type

(keyword
  [
    "as"
    "in"
    "instance_sizeof"
    "offsetof"
    "pointerof"
    "sizeof"
    "typeof"
  ]) @keyword.operator

; A method call with no parentheses, as in puts x or getter x : Int32. A
; name before a type, as in x : Int32, is not a call, because the anchor
; skips the colon. The pattern has no parent node, because a pattern with
; the parent element takes ten times as long to compile.
((identifier) @function.method
  .
  [
    (identifier)
    (string)
    (symbol)
    (number)
    (hash_key)
    (instance_variable)
  ])

(call
  name: (identifier) @function.method)

(call
  name: (constant) @type)

(member
  (identifier) @function.method)

((identifier) @function.builtin
  (#any-of? @function.builtin
    "getter" "setter" "property" "record" "puts" "print" "p" "pp" "raise"
    "loop" "spawn" "sleep" "gets"))

; The name of a method, as in def name, def name(x) or def self.name.
((keyword
  [
    "def"
    "fun"
    "macro"
  ])
  .
  [
    (identifier) @function.method
    (call
      name: (identifier) @function.method)
  ])

((keyword
  "def")
  .
  (self)
  .
  (member
    [
      (identifier) @function.method
      (call
        name: (identifier) @function.method)
    ]))

; The parameters of a method, as in def f(a, b : Int32 = 1, *rest, &block).
((keyword
  [
    "def"
    "fun"
    "macro"
  ])
  .
  (call
    (element
      .
      [
        (identifier) @variable.parameter
        (instance_variable) @variable.parameter
      ])))

((keyword
  "def")
  .
  (call
    (element
      .
      (operator)
      .
      (identifier) @variable.parameter)))

; The parameters of a block, as in do |a, (b, c)|.
(block_parameters
  (identifier) @variable.parameter)

(block_parameters
  (list
    (element
      (identifier) @variable.parameter)))

; An annotation, as in @[Link("m")].
(annotation
  [
    "@["
    "]"
  ] @attribute)

(annotation
  (element
    .
    [
      (constant) @attribute
      (call
        name: (constant) @attribute)
    ]))
