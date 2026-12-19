; The highlights of the small D grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "class") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

(doc_comment) @comment.documentation

(string) @string

(escape_sequence) @string.escape

(character) @character

(number) @number

(operator) @operator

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

(identifier) @variable

; A name in the style of a type, as in Point, and a name in capitals, as in
; MAX_LEN.
((identifier) @type
  (#match? @type "^[A-Z][A-Z0-9_]*[a-z][A-Za-z0-9_]*$"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

((identifier) @constant.builtin
  (#match? @constant.builtin "^__[A-Z_]+__$"))

(primitive_type) @type.builtin

(attribute) @attribute

(keyword) @keyword

(keyword
  [
    "true"
    "false"
  ]) @boolean

(keyword
  "null") @constant.builtin

(keyword
  [
    "this"
    "super"
  ]) @variable.builtin

(keyword
  "return") @keyword.return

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
    "foreach"
    "foreach_reverse"
    "goto"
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
    "import"
    "module"
  ]) @keyword.import

(keyword
  [
    "class"
    "enum"
    "interface"
    "struct"
    "template"
    "union"
  ]) @keyword.type

(keyword
  [
    "abstract"
    "const"
    "export"
    "extern"
    "final"
    "immutable"
    "inout"
    "nothrow"
    "override"
    "package"
    "private"
    "protected"
    "public"
    "pure"
    "ref"
    "scope"
    "shared"
    "static"
    "synchronized"
    "__gshared"
  ]) @keyword.modifier

(keyword
  [
    "cast"
    "delete"
    "in"
    "is"
    "new"
    "typeid"
    "typeof"
  ]) @keyword.operator

(keyword
  [
    "delegate"
    "function"
  ]) @keyword.function

(call
  name: (identifier) @function.call)

(member
  (identifier) @variable.member)

(member
  (call
    name: (identifier) @function.method.call))

; The module of an import, as in import std.stdio.
((keyword
  [
    "import"
    "module"
  ])
  .
  (identifier) @module)

; The name of a type that a declaration makes, as in class Point.
((keyword
  [
    "class"
    "enum"
    "interface"
    "struct"
    "template"
    "union"
  ])
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

; The name of a function that a declaration or a definition makes, as in
; int add(int a) or Point move(Point p).
((primitive_type)
  .
  (call
    name: (identifier) @function))

(source_file
  (identifier)
  .
  (call
    name: (identifier) @function))

(block
  (element
    (identifier)
    .
    (call
      name: (identifier) @function)))
