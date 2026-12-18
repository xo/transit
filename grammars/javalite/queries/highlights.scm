; The highlights of the small Java grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt, and the names of the
; fixture grammar java where that grammar has one.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "class") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

; A comment of Javadoc, as in /** Returns the name. */.
((comment) @comment.documentation
  (#match? @comment.documentation "^/[*][*]"))

[
  (string)
  (text_block)
] @string

(escape_sequence) @string.escape

(char) @character

(number) @number

[
  (boolean)
  (null)
] @constant.builtin

(operator) @operator

(member
  "*" @operator)

[
  ","
  ";"
  ":"
  "::"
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

(identifier) @variable

; By the conventions of Java, a name that starts with a capital letter
; names a type, and a name in capitals names a constant, as in the fixture
; grammar java.
((identifier) @type
  (#match? @type "^[A-Z]"))

((identifier) @constant
  (#match? @constant "^_*[A-Z][A-Z0-9_]+$"))

(primitive_type) @type.builtin

(keyword) @keyword

(keyword
  "var") @type.builtin

(keyword
  "this") @variable.builtin

(keyword
  "super") @function.builtin

(keyword
  [
    "return"
    "yield"
  ]) @keyword.return

(keyword
  [
    "case"
    "default"
    "else"
    "if"
    "switch"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "do"
    "for"
    "goto"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "catch"
    "finally"
    "throw"
    "throws"
    "try"
  ]) @keyword.exception

(keyword
  [
    "class"
    "enum"
    "extends"
    "implements"
    "interface"
    "permits"
    "record"
  ]) @keyword.type

(keyword
  [
    "import"
    "package"
  ]) @keyword.import

(keyword
  [
    "abstract"
    "const"
    "final"
    "native"
    "non-sealed"
    "private"
    "protected"
    "public"
    "sealed"
    "static"
    "strictfp"
    "synchronized"
    "transient"
    "volatile"
  ]) @keyword.modifier

(keyword
  [
    "instanceof"
    "new"
  ]) @keyword.operator

(annotation) @attribute

((annotation) @keyword.type
  (#eq? @keyword.type "@interface"))

(call
  name: (identifier) @function.method.call)

(member
  (identifier) @property)

((member
  (identifier) @type)
  (#match? @type "^[A-Z]"))

((member
  (identifier) @constant)
  (#match? @constant "^_*[A-Z][A-Z0-9_]+$"))

(member
  (call
    name: (identifier) @function.method.call))

(method_reference
  (identifier) @function.method)

; The name of a method that a declaration makes, as in void run() or
; String name(). A call with a parameter, as in List<T> of(T a), is a
; declaration too.
((primitive_type)
  .
  (call
    name: (identifier) @function.method))

[
  (program
    (identifier)
    .
    (call
      name: (identifier) @function.method))
  (element
    (identifier)
    .
    (call
      name: (identifier) @function.method))
]

(call
  name: (identifier) @function.method
  (element
    .
    [
      (primitive_type)
      (identifier)
      (array)
    ]
    .
    (identifier)
    .))

; The parameters of a method, as in (int count, String[] names). Two names
; in a row in a part of a call are a type and a parameter.
(call
  (element
    .
    [
      (primitive_type)
      (identifier)
      (array)
    ]
    .
    (identifier) @variable.parameter))

; The name of a type that a declaration makes, as in class Point or
; record Point(int x, int y).
((keyword
  [
    "class"
    "enum"
    "interface"
    "record"
  ])
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

; The type after new, as in new ArrayList<>() or new Point(1, 2).
((keyword
  "new")
  .
  (call
    name: (identifier) @type))

; The name of a package, as in package com.example or
; import java.util.List.
((keyword
  [
    "import"
    "package"
  ])
  .
  (identifier) @module)

((keyword
  [
    "import"
    "package"
  ])
  .
  (identifier)
  .
  (member
    (identifier) @module)
  (#match? @module "^[a-z]"))

((keyword
  [
    "import"
    "package"
  ])
  .
  (identifier)
  .
  (member)
  .
  (member
    (identifier) @module)
  (#match? @module "^[a-z]"))

((keyword
  [
    "import"
    "package"
  ])
  .
  (identifier)
  .
  (member)
  .
  (member)
  .
  (member
    (identifier) @module)
  (#match? @module "^[a-z]"))

((keyword
  "import")
  .
  (keyword
    "static")
  .
  (identifier) @module)

; The label of a statement, as in break outer.
((keyword
  [
    "break"
    "continue"
  ])
  .
  (identifier) @label)
