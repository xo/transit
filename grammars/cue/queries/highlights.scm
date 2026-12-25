; The highlights of the small CUE grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of the
; code from the order of the items. A node keyword holds an anonymous node
; with the name of the keyword, so a pattern such as (keyword "for") finds
; one keyword. When two patterns capture one node, the last one counts, so a
; pattern for a place comes after the pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(interpolation
  [
    "\\("
    "\\#("
    ")"
  ] @punctuation.special)

(number) @number

[
  (true)
  (false)
] @boolean

[
  (null)
  (top)
  (bottom)
] @constant.builtin

[
  (operator)
  "="
  "?"
] @operator

[
  ":"
  "?:"
  "!:"
  ","
  "."
] @punctuation.delimiter

(_
  [
    "["
    "]"
    "{"
    "}"
  ] @punctuation.bracket)

(list
  [
    "("
    ")"
  ] @punctuation.bracket)

(call
  [
    "("
    ")"
  ] @punctuation.bracket)

(import_declaration
  [
    "("
    ")"
  ] @punctuation.bracket)

(identifier) @variable

; The types of CUE.
((identifier) @type.builtin
  (#any-of? @type.builtin
    "bool" "bytes" "float" "float32" "float64" "int" "int8" "int16" "int32"
    "int64" "int128" "number" "rune" "string" "uint" "uint8" "uint16"
    "uint32" "uint64" "uint128"))

; A definition, as in #Service or _#Port.
((identifier) @type
  (#match? @type "^_?#"))

(keyword) @keyword

(keyword
  [
    "import"
    "package"
  ]) @keyword.import

(keyword
  [
    "else"
    "if"
  ]) @keyword.conditional

(keyword
  [
    "for"
    "in"
  ]) @keyword.repeat

(keyword
  "let") @keyword.storage

(package_clause
  name: (identifier) @module)

(import_spec
  name: (identifier) @module)

(import_spec
  path: (string) @string.special.path)

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "and" "close" "div" "error" "len" "matchIf" "matchN" "mod" "or" "quo"
    "rem"))

(selector
  (identifier) @variable.member)

(selector
  (identifier) @type
  (#match? @type "^_?#"))

(selector
  (call
    name: (identifier) @function.method.call))

; An attribute, as in @go(Name).
(attribute
  [
    (attribute_name)
    "("
    ")"
  ] @attribute)

(attribute
  (text) @string.special)

; A field, as in name: 1, name?: 1 or "my-name": 1.
([
  (identifier)
  (keyword)
  (string)
] @property
  .
  [
    ":"
    "?:"
    "!:"
  ])

; A field that is a definition, as in #Service: { ... }.
((identifier) @type.definition
  .
  [
    ":"
    "?:"
    "!:"
  ]
  (#match? @type.definition "^_?#"))
 