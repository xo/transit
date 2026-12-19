; The highlights of the small Gleam grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; definition from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "fn") finds one keyword. When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

[
  (doc_comment)
  (module_comment)
] @comment.documentation

(string) @string

(escape_sequence) @string.escape

(number) @number

((number) @number.float
  (#match? @number.float "\\."))

(operator) @operator

[
  ","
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
  "#("
] @punctuation.bracket

(identifier) @variable

(discard) @comment.unused

(type_name) @type

((type_name) @boolean
  (#any-of? @boolean "True" "False"))

((type_name) @constant.builtin
  (#eq? @constant.builtin "Nil"))

(attribute) @attribute

(keyword) @keyword

(keyword
  "fn") @keyword.function

(keyword
  [
    "case"
    "if"
    "else"
  ]) @keyword.conditional

(keyword
  [
    "assert"
    "panic"
    "todo"
  ]) @keyword.exception

(keyword
  [
    "import"
    "as"
  ]) @keyword.import

(keyword
  [
    "const"
    "let"
  ]) @keyword.storage

(keyword
  [
    "opaque"
    "pub"
  ]) @keyword.modifier

(keyword
  "type") @keyword.type

(keyword
  "echo") @keyword.debug

(call
  name: (identifier) @function.call)

(call
  name: (type_name) @constructor)

(selector
  (identifier) @variable.member)

(selector
  (call
    name: (identifier) @function.call))

; The name of a function, as in fn add(a: Int).
((keyword
  "fn")
  .
  (call
    name: (identifier) @function))

; The parameters of a function: the first name of a part between two commas.
; A label comes before the name, as in fn f(with label: Int).
((keyword
  "fn")
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

; The module of an import, as in import gleam/io.
((keyword
  "import")
  .
  (identifier) @module)
