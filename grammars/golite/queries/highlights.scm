; The highlights of the small Go grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "func") finds one keyword. When two patterns capture one node,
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

; The predeclared names of Go.
((identifier) @type.builtin
  (#any-of? @type.builtin
    "any" "bool" "byte" "comparable" "complex64" "complex128" "error"
    "float32" "float64" "int" "int8" "int16" "int32" "int64" "rune" "string"
    "uint" "uint8" "uint16" "uint32" "uint64" "uintptr"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "iota" "nil"))

(keyword) @keyword

(keyword
  "func") @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "case"
    "default"
    "else"
    "if"
    "select"
    "switch"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "fallthrough"
    "for"
    "goto"
    "range"
  ]) @keyword.repeat

(keyword
  [
    "import"
    "package"
  ]) @keyword.import

(keyword
  [
    "chan"
    "interface"
    "map"
    "struct"
    "type"
  ]) @keyword.type

(keyword
  [
    "defer"
    "go"
  ]) @keyword.coroutine

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "append" "cap" "clear" "close" "complex" "copy" "delete" "imag" "len"
    "make" "max" "min" "new" "panic" "print" "println" "real" "recover"))

; A conversion to a predeclared type, as in int(x).
((call
  name: (identifier) @type.builtin)
  (#any-of? @type.builtin
    "any" "bool" "byte" "complex64" "complex128" "error" "float32" "float64"
    "int" "int8" "int16" "int32" "int64" "rune" "string" "uint" "uint8"
    "uint16" "uint32" "uint64" "uintptr"))

(selector
  (identifier) @variable.member)

(selector
  (call
    name: (identifier) @function.method.call))

; The name of the package, and the name of an import.
((keyword
  "package")
  .
  (identifier) @module)

((keyword
  "import")
  .
  (identifier) @module)

((keyword
  "import")
  .
  (list
    (element
      (identifier) @module)))

; A type after [], [N] or map[K], as in []string or map[string]T, and the
; key of a map.
((array)
  .
  (identifier) @type
  (#not-any-of? @type
    "any" "bool" "byte" "comparable" "complex64" "complex128" "error"
    "float32" "float64" "int" "int8" "int16" "int32" "int64" "rune" "string"
    "uint" "uint8" "uint16" "uint32" "uint64" "uintptr"))

((keyword
  "chan")
  .
  (identifier) @type
  (#not-any-of? @type
    "any" "bool" "byte" "comparable" "complex64" "complex128" "error"
    "float32" "float64" "int" "int8" "int16" "int32" "int64" "rune" "string"
    "uint" "uint8" "uint16" "uint32" "uint64" "uintptr"))

; The parameters of a function and their types: the first name of a part
; between two commas is a parameter when a type comes after it.
((keyword
  "func")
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
  "func")
  .
  (list)
  .
  (call
    (element
      .
      (identifier) @variable.parameter
      .
      (_))))

; The type parameters and the parameters of a generic function, as in
; func f[T any](x T).
((keyword
  "func")
  .
  (identifier)
  .
  (array
    (element
      .
      (identifier) @type.parameter)))

((keyword
  "func")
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

; The name of a function, as in func f() or func f[T any](), and the name
; of a method, as in func (r *T) m().
((keyword
  "func")
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

((keyword
  "func")
  .
  (list)
  .
  (call
    name: (identifier) @function.method))

; The type of a name in a group, as in func (r Reader) or struct{ X T }. In
; Go, two names in a row in a part of a group are a name and its type.
((element
  .
  (identifier)
  .
  (identifier) @type)
  (#not-any-of? @type
    "any" "bool" "byte" "comparable" "complex64" "complex128" "error"
    "float32" "float64" "int" "int8" "int16" "int32" "int64" "rune" "string"
    "uint" "uint8" "uint16" "uint32" "uint64" "uintptr"))

; The name of a type that a declaration makes, as in type T struct or
; type ( A int ). It is a type, as in the fixture grammar go.
((keyword
  "type")
  .
  (identifier) @type)

((keyword
  "type")
  .
  (list
    (element
      .
      (identifier) @type)))
