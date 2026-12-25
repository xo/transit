; The highlights of the small V grammar. xo wrote this file (D145). It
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

(interpolation
  [
    "${"
    "}"
  ] @punctuation.special)

(format) @string.special

(rune) @character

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
] @punctuation.bracket

(block
  [
    "{"
    "}"
  ] @punctuation.bracket)

(directive) @keyword.directive

(comptime) @keyword.directive

(special_name) @constant.builtin

(identifier) @variable

; A name that starts with a capital letter is a type.
((identifier) @type
  (#match? @type "^[A-Z]"))

((identifier) @type.builtin
  (#any-of? @type.builtin
    "any" "bool" "byte" "byteptr" "chan" "char" "charptr" "f32" "f64" "i16"
    "i32" "i64" "i8" "int" "isize" "map" "rune" "string" "thread" "u128"
    "u16" "u32" "u64" "u8" "usize" "voidptr"))

((identifier) @boolean
  (#any-of? @boolean "false" "true"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "nil" "none"))

; The names that V makes in an or block and in a call such as filter.
((identifier) @variable.builtin
  (#any-of? @variable.builtin "err" "it"))

(keyword) @keyword

(keyword
  "fn") @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "else"
    "if"
    "match"
    "select"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "for"
    "goto"
  ]) @keyword.repeat

(keyword
  [
    "import"
    "module"
  ]) @keyword.import

(keyword
  [
    "enum"
    "implements"
    "interface"
    "struct"
    "type"
    "union"
  ]) @keyword.type

(keyword
  [
    "__global"
    "atomic"
    "const"
    "mut"
    "pub"
    "shared"
    "static"
    "volatile"
  ]) @keyword.modifier

(keyword
  [
    "go"
    "lock"
    "rlock"
    "spawn"
  ]) @keyword.coroutine

(keyword
  [
    "__offsetof"
    "as"
    "in"
    "is"
    "isreftype"
    "or"
    "sizeof"
    "typeof"
  ]) @keyword.operator

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "dump" "eprint" "eprintln" "error" "exit" "isnil" "panic" "print"
    "println"))

; A conversion to a type, as in int(x) or Color(1).
((call
  name: (identifier) @type.builtin)
  (#any-of? @type.builtin
    "bool" "byte" "char" "f32" "f64" "i16" "i32" "i64" "i8" "int" "isize"
    "rune" "string" "u128" "u16" "u32" "u64" "u8" "usize" "voidptr"))

((call
  name: (identifier) @type)
  (#match? @type "^[A-Z]"))

(selector
  (identifier) @variable.member)

((selector
  (identifier) @type)
  (#match? @type "^[A-Z]"))

(selector
  (call
    name: (identifier) @function.method.call))

; A name with a colon after it: the key of a value, as in User{name: 'x'}.
(element
  (identifier) @property
  .
  ":")

; The label of a loop, as in outer: for, and its uses.
(element
  (identifier) @label
  .
  ":"
  .
  (keyword
    "for"))

((keyword
  [
    "break"
    "continue"
    "goto"
  ])
  .
  (identifier) @label)

; The names in an attribute, as in @[inline] or the older [inline].
(attribute
  "@[" @punctuation.bracket)

(attribute
  (element
    (identifier) @attribute))

; The name of a module, as in module main or import os.
((keyword
  [
    "import"
    "module"
  ])
  .
  (identifier) @module)

((keyword
  "import")
  .
  (identifier)
  .
  (selector
    (identifier) @module))

((keyword
  "import")
  .
  (identifier)
  .
  (keyword
    "as")
  .
  (identifier) @module)

((keyword
  "import")
  .
  (identifier)
  .
  (selector)
  .
  (keyword
    "as")
  .
  (identifier) @module)

; The parameters and the receiver of a function: the first name of a part
; between two commas is a parameter when a type comes after it.
((keyword
  "fn")
  .
  [
    (call
      (element
        .
        (identifier) @variable.parameter
        .
        (_)))
    (list
      (element
        .
        (identifier) @variable.parameter
        .
        (_)))
  ])

((keyword
  "fn")
  .
  [
    (call
      (element
        .
        (keyword)
        .
        (identifier) @variable.parameter))
    (list
      (element
        .
        (keyword)
        .
        (identifier) @variable.parameter))
  ])

((keyword
  "fn")
  .
  (list)
  .
  (call
    (element
      .
      (identifier) @variable.parameter
      .
      (_))))

((keyword
  "fn")
  .
  (list)
  .
  (call
    (element
      .
      (keyword)
      .
      (identifier) @variable.parameter)))

; The parameters of a generic function, as in fn f[T](x T).
((keyword
  "fn")
  .
  (identifier)
  .
  (array
    (element
      .
      (identifier) @type.parameter)))

((keyword
  "fn")
  .
  (identifier)
  .
  (array)
  .
  (list
    (element
      .
      (identifier) @variable.parameter
      .
      (_))))

; The name of a function, as in fn f() or fn f[T](), and the name of a
; method, as in fn (r Rect) area().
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
  (list)
  .
  (call
    name: (identifier) @function.method))

; A function of C, as in fn C.puts(s &char) int.
((keyword
  "fn")
  .
  (identifier) @module
  .
  (selector
    (call
      name: (identifier) @function)))

; The name of a type that a declaration makes, as in struct Point.
((keyword
  [
    "enum"
    "interface"
    "struct"
    "type"
    "union"
  ])
  .
  (identifier) @type.definition)

; The name of a constant, as in const max = 10.
((keyword
  "const")
  .
  (identifier) @constant)
