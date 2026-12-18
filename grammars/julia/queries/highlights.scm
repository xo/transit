; The highlights of the small Julia grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of an
; expression from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as
; (keyword "function") finds one keyword. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

[
  (string)
  (prefixed_string)
] @string

(command_string) @string.special

; A regular expression, as in r"[a-z]+".
((prefixed_string) @string.regexp
  (#match? @string.regexp "^r\""))

(escape_sequence) @string.escape

(character) @character

(symbol) @string.special.symbol

(number) @number

[
  (true)
  (false)
] @boolean

[
  (operator)
  "="
  "->"
  "::"
  "<:"
  ">:"
  "..."
  "?"
  "$"
] @operator

[
  ","
  ":"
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
  ".("
] @punctuation.bracket

; The $ and the parentheses of an interpolation in a string.
(interpolation
  [
    "$"
    "("
    ")"
  ] @punctuation.special)

(identifier) @variable

(macro) @function.macro

(keyword) @keyword

(keyword
  [
    "function"
    "macro"
  ]) @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "else"
    "elseif"
    "if"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "for"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "export"
    "import"
    "public"
    "using"
  ]) @keyword.import

(keyword
  [
    "catch"
    "finally"
    "try"
  ]) @keyword.exception

(keyword
  [
    "abstract"
    "const"
    "global"
    "local"
    "mutable"
    "primitive"
  ]) @keyword.modifier

(keyword
  [
    "in"
    "isa"
    "where"
  ]) @keyword.operator

(keyword
  [
    "struct"
  ]) @keyword.type

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "abs" "all" "any" "append!" "collect" "convert" "copy" "deepcopy" "eltype"
    "error" "eachindex" "enumerate" "filter" "first" "get" "haskey" "isempty"
    "isnothing" "keys" "last" "length" "map" "max" "maximum" "min" "minimum"
    "ndims" "pop!" "print" "println" "push!" "reduce" "show" "size" "sort"
    "string" "sum" "throw" "typeof" "values" "zeros" "zip"))

(field
  (identifier) @variable.member)

(field
  (call
    name: (identifier) @function.method.call))

; The constants of Julia.
((identifier) @constant.builtin
  (#any-of? @constant.builtin
    "Inf" "NaN" "missing" "nothing" "pi" "im" "π" "ℯ" "C_NULL" "ARGS" "ENV"
    "stdin" "stdout" "stderr"))

; type after abstract or primitive.
((keyword
  [
    "abstract"
    "primitive"
  ])
  .
  (identifier) @keyword.type
  (#eq? @keyword.type "type"))

; The type after ::, <: or >:, as in x::Int or T <: Real.
([
  "::"
  "<:"
  ">:"
]
  .
  (identifier) @type)

; The parameters of a type in braces, as in Vector{Int}.
(object
  (element
    .
    (identifier) @type))

; The types of Julia.
((identifier) @type.builtin
  (#any-of? @type.builtin
    "Any" "AbstractArray" "AbstractDict" "AbstractFloat" "AbstractString"
    "AbstractVector" "AbstractMatrix" "Array" "Bool" "Char" "Complex" "Dict"
    "Float16" "Float32" "Float64" "Function" "Int" "Int8" "Int16" "Int32"
    "Int64" "Int128" "Integer" "Matrix" "Missing" "NamedTuple" "Nothing"
    "Number" "Pair" "Real" "Set" "String" "Symbol" "Tuple" "Type" "UInt"
    "UInt8" "UInt16" "UInt32" "UInt64" "UInt128" "Union" "Vector"))

; The name of a type, as in struct Point or abstract type Shape.
((keyword
  "struct")
  .
  (identifier) @type)

((keyword
  [
    "abstract"
    "primitive"
  ])
  .
  (identifier)
  .
  (identifier) @type)

; The name of a module, and the names after using or import.
((keyword
  [
    "baremodule"
    "import"
    "module"
    "using"
  ])
  .
  (identifier) @module)

; The parameters of a function, as in function f(a, b::Int; c=1).
((keyword
  "function")
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

((keyword
  "function")
  .
  (call
    (element
      (identifier)
      .
      ";"
      .
      (identifier) @variable.parameter)))

; The name of a function or a macro, as in function f(x), and the module
; and the name of function Base.show(x).
((keyword
  [
    "function"
    "macro"
  ])
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

((keyword
  "function")
  .
  (identifier) @module
  .
  (field
    (call
      name: (identifier) @function)))

; A keyword argument, as in f(x; key=1) or f(key=1).
(call
  (element
    .
    (identifier) @variable.parameter
    .
    "="))

(call
  (element
    ";"
    .
    (identifier) @variable.parameter
    .
    "="))
