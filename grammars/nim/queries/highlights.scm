; The highlights of the small Nim grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "proc") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

(doc_comment) @comment.documentation

(string) @string

(escape_sequence) @string.escape

(character) @character

(number) @number

((number) @number.float
  (#match? @number.float "[.eE]|'?[fFdD]"))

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

(pragma
  [
    "{."
    ".}"
    "}"
  ] @punctuation.special)

(identifier) @variable

; A name in the style of a type, as in Shape, and a name in capitals, as in
; MAX_LEN.
((identifier) @type
  (#match? @type "^[A-Z][A-Z0-9_]*[a-z][A-Za-z0-9_]*$"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

; The basic types of Nim, and the types of the system module.
((identifier) @type.builtin
  (#any-of? @type.builtin
    "int" "int8" "int16" "int32" "int64" "uint" "uint8" "uint16" "uint32"
    "uint64" "float" "float32" "float64" "bool" "char" "string" "cstring"
    "pointer" "seq" "array" "set" "openArray" "varargs" "void" "auto" "any"
    "untyped" "typed" "typedesc" "range" "byte" "Natural" "Positive"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @variable.builtin
  (#eq? @variable.builtin "result"))

(keyword) @keyword

(keyword
  "nil") @constant.builtin

(keyword
  [
    "converter"
    "func"
    "iterator"
    "macro"
    "method"
    "proc"
    "template"
  ]) @keyword.function

(keyword
  [
    "return"
    "yield"
  ]) @keyword.return

(keyword
  [
    "case"
    "elif"
    "else"
    "if"
    "of"
    "when"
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
    "except"
    "finally"
    "raise"
    "try"
  ]) @keyword.exception

(keyword
  [
    "export"
    "from"
    "import"
    "include"
  ]) @keyword.import

(keyword
  [
    "and"
    "div"
    "in"
    "is"
    "isnot"
    "mod"
    "not"
    "notin"
    "or"
    "shl"
    "shr"
    "xor"
  ]) @keyword.operator

(keyword
  [
    "concept"
    "distinct"
    "enum"
    "object"
    "ptr"
    "ref"
    "tuple"
    "type"
  ]) @keyword.type

(keyword
  [
    "const"
    "let"
    "var"
  ]) @keyword.storage

(call
  name: (identifier) @function.call)

(member
  (identifier) @variable.member)

(member
  (call
    name: (identifier) @function.method.call))

; The names in a pragma, as in {.inline, raises: [].}.
(pragma
  (element
    .
    (identifier) @attribute))

; The module of an import, as in import std/strutils.
((keyword
  [
    "from"
    "import"
    "include"
  ])
  .
  (identifier) @module)

; The name of a procedure, as in proc add(a: int) or proc add*(a: int).
((keyword
  [
    "converter"
    "func"
    "iterator"
    "macro"
    "method"
    "proc"
    "template"
  ])
  .
  [
    (identifier) @function
    (call
      name: (identifier) @function)
  ])

; The parameters of a procedure: the first name of a part between two
; commas.
((keyword
  [
    "converter"
    "func"
    "iterator"
    "macro"
    "method"
    "proc"
    "template"
  ])
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

((keyword
  [
    "converter"
    "func"
    "iterator"
    "macro"
    "method"
    "proc"
    "template"
  ])
  .
  (identifier)
  .
  (operator)
  .
  (list
    (element
      .
      (identifier) @variable.parameter)))
