; The highlights of the small Hare grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "fn") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

[
  (string)
  (raw_string)
] @string

(escape_sequence) @string.escape

(format_specifier) @string.special

(rune) @character

(number) @number

(boolean) @boolean

(null) @constant.builtin

(operator) @operator

(operator
  "_") @character.special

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

(attribute) @attribute

(module) @module

(identifier) @variable

; A name in capitals is a constant or a value of an enum.
((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

(primitive_type) @type.builtin

(builtin) @function.builtin

(keyword) @keyword

(keyword
  "fn") @keyword.function

(keyword
  [
    "return"
    "yield"
  ]) @keyword.return

(keyword
  [
    "case"
    "else"
    "if"
    "match"
    "switch"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "for"
  ]) @keyword.repeat

(keyword
  "use") @keyword.import

(keyword
  [
    "enum"
    "struct"
    "type"
    "union"
  ]) @keyword.type

(keyword
  [
    "const"
    "def"
    "export"
    "let"
    "nullable"
    "static"
  ]) @keyword.modifier

(keyword
  [
    "as"
    "is"
  ]) @keyword.operator

(member
  (identifier) @variable.member)

(call
  name: (identifier) @function.call)

(member
  (call
    name: (identifier) @function.method.call))

; The word size with no ( after it is a type, as in n: size.
(source_file
  (builtin
    "size") @type.builtin
  .
  [
    (operator)
    (block)
    ";"
  ])

(element
  (builtin
    "size") @type.builtin
  .
  [
    (operator)
    (block)
    ";"
  ])

(element
  (builtin
    "size") @type.builtin
  .)

; The type of a name or of a cast, as in x: point or *io::file.
(element
  ":"
  .
  (identifier) @type)

(element
  (operator
    "*")
  .
  (module)
  .
  (identifier) @type)

(element
  ":"
  .
  (module)
  .
  (identifier) @type)

(element
  ":"
  .
  (operator
    "*")
  .
  (identifier) @type)

; The type after as or is, as in x as point or x is io::error.
((keyword
  [
    "as"
    "is"
  ])
  .
  (identifier) @type)

((keyword
  [
    "as"
    "is"
  ])
  .
  (module)
  .
  (identifier) @type)

; A type in a tagged union, as in (int | overflow).
(element
  (identifier) @type
  .
  (operator
    "|"))

(element
  (operator
    "|")
  .
  (identifier) @type)

(element
  (operator
    "|")
  .
  (module)
  .
  (identifier) @type)

; The type of an element of an array or a slice, as in [3]point, and the
; type that nullable *point points to.
(element
  (array)
  .
  (identifier) @type)

; A name after a semicolon starts a statement. An anchor skips an anonymous
; node, so the pattern above also finds the x of a[0]; x = 1.
(element
  ";"
  .
  (identifier) @variable)

((keyword
  "nullable")
  .
  (operator
    "*")
  .
  (identifier) @type)

; The type of the value of a struct, as in point { x = 1 }.
[
  (source_file
    (identifier) @type
    .
    (block))
  (element
    (identifier) @type
    .
    (block))
]

; The type of the result of a function, as in fn f() point.
((keyword
  "fn")
  .
  (call)
  .
  (identifier) @type)

((keyword
  "fn")
  .
  (call)
  .
  (module)
  .
  (identifier) @type)

; The name of a module, as in use fmt;, use os::exec; or
; use sh = crypto::sha256;.
(source_file
  (keyword
    "use")
  .
  (identifier) @module)

(source_file
  (keyword
    "use")
  .
  (module)
  .
  (identifier) @module)

(source_file
  (keyword
    "use")
  .
  (identifier)
  .
  (operator
    "=")
  .
  (module)
  .
  (identifier) @module)

; The name of a function that a declaration makes, as in fn main() void.
((keyword
  "fn")
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

((keyword
  "fn")
  .
  (module)
  .
  (call
    name: (identifier) @function))

; The parameters of a function, and the fields of a struct.
((keyword
  "fn")
  .
  [
    (call
      (element
        .
        (identifier) @variable.parameter
        .
        ":"))
    (list
      (element
        .
        (identifier) @variable.parameter
        .
        ":"))
  ])

((keyword
  [
    "struct"
    "union"
  ])
  .
  (block
    (element
      .
      (identifier) @property
      .
      ":")))

((keyword
  "struct")
  .
  (attribute)
  .
  (block
    (element
      .
      (identifier) @property
      .
      ":")))

; A field of the value of a struct, as in point { x = 1, y = 2 }. The comma
; tells it from an assignment in a block.
(block
  (element
    .
    (identifier) @property
    .
    (operator
      "="))
  .
  ","
  (#match? @property "^[a-z_]"))

; The name of a type and of a constant that a declaration makes, as in
; type point = struct { x: int } or def MAX: int = 10.
((keyword
  "type")
  .
  (identifier) @type.definition)

((keyword
  "def")
  .
  (identifier) @constant)

; A label, as in for :outer (true) and break :outer.
((keyword
  [
    "break"
    "continue"
    "for"
    "yield"
  ])
  .
  ":"
  .
  (identifier) @label)

((operator
  "=")
  .
  ":"
  .
  (identifier) @label)
