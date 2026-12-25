; The highlights of the small Cap'n Proto grammar. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "struct") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(data) @string.special

(number) @number

(ordinal) @label

[
  "->"
  "="
  "-"
  "+"
  "*"
] @operator

[
  ","
  ";"
  ":"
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

; The name of a type starts with a capital letter, as in Person or in
; Person.Type.
((identifier) @type
  (#match? @type "^([.A-Za-z0-9_]*\\.)?[A-Z][A-Za-z0-9_]*$"))

((identifier) @type.builtin
  (#any-of? @type.builtin
    "AnyList" "AnyPointer" "AnyStruct" "Bool" "Capability" "Data" "Float32"
    "Float64" "Int16" "Int32" "Int64" "Int8" "List" "Text" "UInt16"
    "UInt32" "UInt64" "UInt8" "Void"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @number
  (#any-of? @number "inf" "nan"))

((identifier) @constant.builtin
  (#eq? @constant.builtin "void"))

(keyword) @keyword

(keyword
  [
    "embed"
    "import"
    "using"
  ]) @keyword.import

(keyword
  [
    "enum"
    "group"
    "interface"
    "struct"
    "union"
  ]) @keyword.type

(keyword
  [
    "extends"
    "stream"
  ]) @keyword.modifier

; An annotation, as in $Cxx.namespace("a").
("$" @punctuation.special
  .
  (identifier) @attribute)

; A method of an interface, as in read @0 (a :Int64) -> (b :Data), or as in
; read @0 Params -> Results. An anchor before a named node skips the
; punctuation, so this pattern finds a field too. The next pattern corrects
; it.
(block
  [
    (identifier)
    (keyword)
  ] @function.method
  .
  (ordinal)
  .
  [
    (list)
    (array)
    (identifier)
  ])

; The name of a field, as in name @0 :Text, and a field with the name of a
; keyword, as in struct @1 :Bool.
(block
  [
    (identifier)
    (keyword)
  ] @property
  .
  (ordinal)
  .
  ":")

; The name of a union or a group, as in address :union.
(block
  [
    (identifier)
    (keyword)
  ] @property
  .
  ":")

; A value of an enum.
((keyword
  "enum")
  .
  (identifier)
  .
  (block
    [
      (identifier)
      (keyword)
    ] @constant
    .
    (ordinal)))

((keyword
  "enum")
  .
  (identifier)
  .
  (ordinal)
  .
  (block
    [
      (identifier)
      (keyword)
    ] @constant
    .
    (ordinal)))

; A parameter or a result of a method, as in (a :Int64).
(element
  .
  [
    (identifier)
    (keyword)
  ] @variable.parameter
  .
  ":")

; A field of a struct in a value, as in (name = "a").
(element
  .
  [
    (identifier)
    (keyword)
  ] @property
  .
  "=")

; The names that const, annotation and using make.
((keyword
  "const")
  .
  (identifier) @constant)

((keyword
  "annotation")
  .
  (identifier) @attribute)

((keyword
  "using")
  .
  (identifier) @module
  .
  "="
  .
  (keyword
    "import")
  .
  (string)
  .
  ";")
