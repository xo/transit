; The highlights of the small Mojo grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "struct") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

(hash_bang_line) @keyword.directive

(string) @string

(escape_sequence) @string.escape

(number) @number

[
  (true)
  (false)
] @boolean

(none) @constant.builtin

(ellipsis) @punctuation.special

(operator) @operator

[
  ","
  ":"
  ";"
  "."
  "!"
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
    "{"
    "}"
  ] @punctuation.special)

(identifier) @variable

; By the conventions of Mojo, a name that starts with a capital letter is a
; type, and a name in capitals is a constant.
((identifier) @type
  (#match? @type "^_*[A-Z]"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

((identifier) @type.builtin
  (#match? @type.builtin
    "^(Self|Bool|Int|UInt|U?Int(8|16|32|64|128|256)|B?Float(16|32|64)|Byte|DType|SIMD|Scalar|String|StringLiteral|StringSlice|StaticString|NoneType|AnyType|List|Dict|Set|Tuple|Optional|Variant|Error)$"))

(decorator) @attribute

(keyword) @keyword

(keyword
  [
    "def"
    "fn"
    "lambda"
  ]) @keyword.function

(keyword
  [
    "return"
    "yield"
  ]) @keyword.return

(keyword
  [
    "elif"
    "else"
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
    "as"
    "from"
    "import"
  ]) @keyword.import

(keyword
  [
    "except"
    "finally"
    "raise"
    "raises"
    "try"
  ]) @keyword.exception

(keyword
  [
    "async"
    "await"
  ]) @keyword.coroutine

(keyword
  [
    "class"
    "struct"
    "trait"
  ]) @keyword.type

(keyword
  [
    "alias"
    "borrowed"
    "comptime"
    "inout"
    "owned"
    "var"
  ]) @keyword.modifier

(keyword
  [
    "and"
    "in"
    "is"
    "not"
    "or"
  ]) @keyword.operator

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "abort" "abs" "all" "any" "bin" "chr" "constrained" "debug_assert"
    "divmod" "enumerate" "hash" "hex" "input" "isinstance" "iter" "len"
    "max" "min" "next" "oct" "open" "ord" "pow" "print" "range" "rebind"
    "repr" "reversed" "round" "slice" "sort" "swap" "zip"))

; A call of a name that starts with a capital letter makes a value of a
; struct.
((call
  name: (identifier) @constructor)
  (#match? @constructor "^_*[A-Z]"))

(attribute
  (identifier) @variable.member)

((attribute
  (identifier) @type)
  (#match? @type "^[A-Z]"))

((attribute
  (identifier) @constant)
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

(attribute
  (call
    name: (identifier) @function.method.call))

; The name of a module, as in from std.memory import memcpy.
((keyword
  [
    "from"
    "import"
  ])
  .
  (identifier) @module)

((keyword
  "from")
  .
  (identifier)
  .
  (attribute
    (identifier) @module))

((keyword
  "from")
  .
  (identifier)
  .
  (attribute)
  .
  (attribute
    (identifier) @module))

; The first name that a module gives, as in from memory import memcpy.
((keyword
  "from")
  .
  (identifier)
  .
  (keyword
    "import")
  .
  (identifier) @variable)

((attribute)
  .
  (keyword
    "import")
  .
  (identifier) @variable)

((keyword
  "from")
  .
  (identifier)
  .
  (keyword
    "import")
  .
  (identifier) @type
  (#match? @type "^[A-Z]"))

((attribute)
  .
  (keyword
    "import")
  .
  (identifier) @type
  (#match? @type "^[A-Z]"))

; A call with parameters, as in vectorize[f, 4](n) or p.load[width=4](0).
(module
  (identifier) @function.call
  .
  (array)
  .
  (list)
  (#match? @function.call "^[a-z_]"))

(element
  (identifier) @function.call
  .
  (array)
  .
  (list)
  (#match? @function.call "^[a-z_]"))

(module
  (attribute
    (identifier) @function.method.call)
  .
  (array)
  .
  (list)
  (#match? @function.method.call "^[a-z_]"))

(element
  (attribute
    (identifier) @function.method.call)
  .
  (array)
  .
  (list)
  (#match? @function.method.call "^[a-z_]"))

; The name of a function, as in fn f() or fn f[T: AnyType]().
((keyword
  [
    "def"
    "fn"
  ])
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

; The name of a struct or a trait.
((keyword
  [
    "class"
    "struct"
    "trait"
  ])
  .
  [
    (call
      name: (identifier) @type.definition)
    (identifier) @type.definition
  ])

; The parameters of a function or a struct, as in [T: AnyType, //, n: Int].
((keyword
  [
    "def"
    "fn"
    "struct"
  ])
  .
  (identifier)
  .
  (array
    (element
      (identifier) @type.parameter
      .
      ":")))

; The arguments of a function, as in def f(a, b: Int = 1, *args).
((keyword
  [
    "def"
    "fn"
  ])
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

((keyword
  [
    "def"
    "fn"
  ])
  .
  (call
    (element
      .
      (operator)
      .
      (identifier) @variable.parameter)))

((keyword
  [
    "def"
    "fn"
  ])
  .
  (identifier)
  .
  (array)
  .
  (list
    (element
      .
      (identifier) @variable.parameter)))

((keyword
  [
    "def"
    "fn"
  ])
  .
  (identifier)
  .
  (array)
  .
  (list
    (element
      .
      (operator)
      .
      (identifier) @variable.parameter)))

; An argument by name, as in f(key=1) or List[Int](capacity=1), and a
; parameter by name, as in p.load[width=4](0).
[
  (call
    (element
      .
      (identifier) @variable.parameter
      .
      (operator
        "=")))
  (list
    (element
      .
      (identifier) @variable.parameter
      .
      (operator
        "=")))
  (array
    (element
      .
      (identifier) @variable.parameter
      .
      (operator
        "=")))
]

; The convention of an argument, as in mut self, out self or
; ref [origin] self, and the argument after it.
(element
  .
  (identifier) @_convention
  .
  (identifier) @variable.parameter
  (#any-of? @_convention "deinit" "mut" "out" "read" "ref")
  (#match? @variable.parameter "^[a-z_]"))

(element
  .
  (identifier) @keyword.modifier
  .
  (identifier)
  (#any-of? @keyword.modifier "deinit" "mut" "out" "read" "ref"))

(element
  .
  (identifier) @keyword.modifier
  .
  (array)
  .
  (identifier) @variable.parameter
  (#eq? @keyword.modifier "ref"))

(element
  .
  (keyword)
  .
  (identifier) @variable.parameter
  .
  ":")

; A reference that a statement makes or that a function returns, as in
; ref x = y, for ref x in xs or -> ref [self] T.
(module
  (identifier) @keyword.modifier
  .
  [
    (identifier)
    (array)
  ]
  (#eq? @keyword.modifier "ref"))

; The effect of a function type, as in fn(Int) capturing [_] -> None.
([
  (module
    (identifier) @keyword.modifier
    .
    [
      (array)
      (object)
      (operator
        "->")
    ])
  (element
    (identifier) @keyword.modifier
    .
    [
      (array)
      (object)
      (operator
        "->")
    ])
]
  (#any-of? @keyword.modifier "capturing" "escaping" "unified"))

; self, also where it is an argument.
((identifier) @variable.builtin
  (#eq? @variable.builtin "self"))
