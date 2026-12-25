; The highlights of the small Odin grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "proc") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

[
  (string)
  (raw_string)
] @string

(escape_sequence) @string.escape

(rune) @character

(number) @number

(operator) @operator

(operator
  ":") @punctuation.delimiter

(operator
  "---") @constant.builtin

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
  "{"
  "}"
] @punctuation.bracket

(build_tag) @keyword.directive

(directive) @keyword.directive

(polymorphic_name) @type.parameter

(identifier) @variable

; A name that starts with a capital letter is a type, and a name in capitals
; is a constant.
((identifier) @type
  (#match? @type "^[A-Z]"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

((identifier) @type.builtin
  (#match? @type.builtin
    "^(any|bool|b8|b(16|32|64)(le|be)?|byte|cstring|cstring16|rawptr|rune|string|string16|int|uint|uintptr|[iu]8|[iu](16|32|64|128)(le|be)?|f(16|32|64)(le|be)?|complex(32|64|128)|quaternion(64|128|256))$"))

((identifier) @boolean
  (#any-of? @boolean "false" "true"))

((identifier) @constant.builtin
  (#eq? @constant.builtin "nil"))

((identifier) @character.special
  (#eq? @character.special "_"))

(keyword) @keyword

(keyword
  "proc") @keyword.function

(keyword
  [
    "or_return"
    "return"
  ]) @keyword.return

(keyword
  [
    "case"
    "else"
    "if"
    "switch"
    "when"
    "where"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "do"
    "fallthrough"
    "for"
    "or_break"
    "or_continue"
  ]) @keyword.repeat

(keyword
  [
    "foreign"
    "import"
    "package"
  ]) @keyword.import

(keyword
  [
    "bit_field"
    "bit_set"
    "distinct"
    "dynamic"
    "enum"
    "map"
    "matrix"
    "struct"
    "typeid"
    "union"
  ]) @keyword.type

(keyword
  [
    "auto_cast"
    "cast"
    "in"
    "not_in"
    "or_else"
    "transmute"
  ]) @keyword.operator

(keyword
  "context") @variable.builtin

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "abs" "align_of" "append" "assert" "cap" "clamp" "clear" "copy" "delete"
    "free" "free_all" "len" "make" "max" "min" "new" "new_clone" "offset_of"
    "panic" "pop" "raw_data" "reserve" "resize" "size_of" "soa_zip" "swizzle"
    "type_info_of" "type_of" "typeid_of"))

; A conversion to a type, as in f32(x) or Handle(1).
((call
  name: (identifier) @type)
  (#match? @type "^[A-Z]"))

((call
  name: (identifier) @type.builtin)
  (#match? @type.builtin
    "^(bool|b8|b(16|32|64)(le|be)?|byte|cstring|cstring16|rawptr|rune|string|string16|int|uint|uintptr|[iu]8|[iu](16|32|64|128)(le|be)?|f(16|32|64)(le|be)?|complex(32|64|128)|quaternion(64|128|256))$"))

(selector
  (identifier) @variable.member)

((selector
  (identifier) @type)
  (#match? @type "^[A-Z]"))

((selector
  (identifier) @constant)
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

(selector
  (call
    name: (identifier) @function.method.call))

; An attribute, as in @private or @(link_name="puts").
(attribute
  "@" @attribute)

(attribute
  (identifier) @attribute)

(attribute
  (list
    (element
      .
      (identifier) @attribute)))

; The name of a package, as in package main or import rl "vendor:raylib".
((keyword
  [
    "foreign"
    "import"
    "package"
  ])
  .
  (identifier) @module)

; A parameter with a type, as in (x: int), and a field of a struct, as in
; { x: int }.
(list
  (element
    .
    (identifier) @variable.parameter
    .
    (operator
      ":")))

((keyword
  "struct")
  .
  (block
    (element
      .
      (identifier) @property
      .
      (operator
        ":"))))

((directive)
  .
  (block
    (element
      .
      (identifier) @property
      .
      (operator
        ":"))))

((list)
  .
  (block
    (element
      .
      (identifier) @property
      .
      (operator
        ":"))))

; A field of a value of a struct, as in Point{x = 1, y = 2}. The comma tells
; it from an assignment in a block, as in if ok { x = 1 }.
(block
  (element
    .
    (identifier) @property
    .
    (operator
      "="))
  .
  ",")

(block
  ","
  .
  (element
    .
    (identifier) @property
    .
    (operator
      "=")))

; The name of a type that a declaration makes, as in Point :: struct.
((identifier) @type.definition
  .
  (operator
    "::")
  .
  (keyword
    [
      "bit_field"
      "bit_set"
      "distinct"
      "enum"
      "struct"
      "union"
    ]))

; The name of a procedure that a declaration makes, as in main :: proc()
; or add :: #force_inline proc().
((identifier) @function
  .
  (operator
    "::")
  .
  (keyword
    "proc"))

((identifier) @function
  .
  (operator
    "::")
  .
  (directive)
  .
  (keyword
    "proc"))

; The label of a loop, as in outer: for, and its uses.
((identifier) @label
  .
  (operator
    ":")
  .
  (keyword
    [
      "for"
      "switch"
    ]))

((keyword
  [
    "break"
    "continue"
  ])
  .
  (identifier) @label)
