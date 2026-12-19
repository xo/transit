; The highlights of the small Jsonnet grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of an
; object and a function from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as (keyword
; "local") finds one keyword. When two patterns capture one node, the last
; one counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

[
  (string)
  (text_block)
] @string

(escape_sequence) @string.escape

(number) @number

[
  (true)
  (false)
] @boolean

(null) @constant.builtin

[
  (self)
  (super)
  (dollar)
] @variable.builtin

(operator) @operator

[
  ":"
  "::"
  ":::"
  "+:"
  "+::"
  "+:::"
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

(identifier) @variable

(keyword) @keyword

(keyword
  "function") @keyword.function

(keyword
  [
    "else"
    "if"
    "then"
  ]) @keyword.conditional

(keyword
  "for") @keyword.repeat

(keyword
  [
    "import"
    "importbin"
    "importstr"
  ]) @keyword.import

(keyword
  [
    "assert"
    "error"
  ]) @keyword.exception

(keyword
  "in") @keyword.operator

(keyword
  "local") @keyword.storage

(call
  name: (identifier) @function.call)

(selector
  (identifier) @variable.member)

(selector
  (call
    name: (identifier) @function.method.call))

; The standard library, as in std.length(x).
((identifier) @module.builtin
  (#eq? @module.builtin "std"))

; A field of an object, as in { name: 1 } or { "name":: 2 }.
(object
  (element
    .
    [
      (identifier)
      (string)
    ] @property
    .
    [
      ":"
      "::"
      ":::"
      "+:"
      "+::"
      "+:::"
    ]))

; A method of an object and its parameters, as in { f(x):: x }.
(object
  (element
    .
    (call
      name: (identifier) @function.method)
    .
    [
      ":"
      "::"
      ":::"
      "+:"
      "+::"
      "+:::"
    ]))

(object
  (element
    .
    (call
      (element
        .
        (identifier) @variable.parameter))
    .
    [
      ":"
      "::"
      ":::"
      "+:"
      "+::"
      "+:::"
    ]))

; A local function and its parameters, as in local f(x) = x.
((keyword
  "local")
  .
  (call
    name: (identifier) @function))

((keyword
  "local")
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

; The parameters of a function, as in function(x, y=1).
((keyword
  "function")
  .
  (list
    (element
      .
      (identifier) @variable.parameter)))
