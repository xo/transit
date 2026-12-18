; The highlights of the small Python grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "def")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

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

; The braces of a {} in an f-string.
(interpolation
  [
    "{"
    "}"
  ] @punctuation.special)

(identifier) @variable

; A name in capitals is a constant.
((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

(decorator) @attribute

(keyword) @keyword

(keyword
  [
    "def"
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
    "try"
  ]) @keyword.exception

(keyword
  [
    "async"
    "await"
  ]) @keyword.coroutine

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
    "abs" "aiter" "all" "anext" "any" "ascii" "bin" "bool" "breakpoint"
    "bytearray" "bytes" "callable" "chr" "classmethod" "compile" "complex"
    "delattr" "dict" "dir" "divmod" "enumerate" "eval" "exec" "filter"
    "float" "format" "frozenset" "getattr" "globals" "hasattr" "hash" "help"
    "hex" "id" "input" "int" "isinstance" "issubclass" "iter" "len" "list"
    "locals" "map" "max" "memoryview" "min" "next" "object" "oct" "open"
    "ord" "pow" "print" "property" "range" "repr" "reversed" "round" "set"
    "setattr" "slice" "sorted" "staticmethod" "str" "sum" "super" "tuple"
    "type" "vars" "zip" "__import__"))

; A call of a name that starts with a capital letter makes an object of a
; class.
((call
  name: (identifier) @constructor)
  (#match? @constructor "^_*[A-Z][A-Za-z0-9_]*[a-z][A-Za-z0-9_]*$"))

(attribute
  (identifier) @variable.member)

(attribute
  (call
    name: (identifier) @function.method.call))

; The name after import or from, as in import os or from os import path.
((keyword
  [
    "from"
    "import"
  ])
  .
  (identifier) @module)

; The soft keywords match, case and type, where they start a statement.
((identifier) @keyword.conditional
  .
  [
    (identifier)
    (call)
    (attribute)
    (list)
    (array)
    (string)
    (number)
  ]
  (#any-of? @keyword.conditional "match" "case"))

; The parameters of a function, as in def f(a, b=1, *args).
((keyword
  "def")
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

((keyword
  "def")
  .
  (call
    (element
      .
      (operator)
      .
      (identifier) @variable.parameter)))

; The type of a parameter, as in def f(a: int).
((keyword
  "def")
  .
  (call
    (element
      .
      (identifier)
      .
      ":"
      .
      (identifier) @type)))

; The types of the annotations that Python defines.
((identifier) @type.builtin
  (#any-of? @type.builtin
    "bool" "bytearray" "bytes" "complex" "dict" "float" "frozenset" "int"
    "list" "object" "set" "str" "tuple"))

; The parameters of a lambda, up to the colon.
((keyword
  "lambda")
  .
  (identifier) @variable.parameter)

; The name of a function, as in def f().
((keyword
  "def")
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

; The name of a class, as in class C(Base).
((keyword
  "class")
  .
  [
    (call
      name: (identifier) @type)
    (identifier) @type
  ])

; A keyword argument, as in f(key=1) or @dataclass(frozen=True).
(call
  (element
    .
    (identifier) @variable.parameter
    .
    (operator) @_op
    (#eq? @_op "=")))

((decorator)
  .
  (list
    (element
      .
      (identifier) @variable.parameter
      .
      (operator) @_op
      (#eq? @_op "="))))

; self and cls, also where they are parameters.
((identifier) @variable.builtin
  (#any-of? @variable.builtin "self" "cls"))
