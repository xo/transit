; The highlights of the small Protocol Buffers grammar. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; definition from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "message") finds one keyword. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(number) @number

[
  "="
  "-"
  "+"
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
  "<"
  ">"
] @punctuation.bracket

(identifier) @variable

((identifier) @type.builtin
  (#any-of? @type.builtin
    "bool" "bytes" "double" "fixed32" "fixed64" "float" "int32" "int64"
    "sfixed32" "sfixed64" "sint32" "sint64" "string" "uint32" "uint64"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @number
  (#any-of? @number "inf" "nan"))

(keyword) @keyword

(keyword
  [
    "import"
    "package"
  ]) @keyword.import

(keyword
  [
    "enum"
    "extend"
    "group"
    "map"
    "message"
    "oneof"
    "service"
  ]) @keyword.type

(keyword
  "rpc") @keyword.function

(keyword
  "returns") @keyword.return

(keyword
  [
    "optional"
    "public"
    "repeated"
    "required"
    "stream"
    "weak"
  ]) @keyword.modifier

; The name of the package.
((keyword
  "package")
  .
  (identifier) @module)

; The types of a field, as in Foo name = 1, and the types of a map.
(block
  (identifier) @type
  .
  [
    (identifier)
    (keyword)
  ]
  .
  "="
  (#not-any-of? @type
    "bool" "bytes" "double" "fixed32" "fixed64" "float" "int32" "int64"
    "sfixed32" "sfixed64" "string" "uint32" "uint64" "sint32" "sint64"))

(type_arguments
  (element
    (identifier) @type
    (#not-any-of? @type
      "bool" "bytes" "double" "fixed32" "fixed64" "float" "int32" "int64"
      "sfixed32" "sfixed64" "string" "uint32" "uint64" "sint32" "sint64")))

; The name of a field, and a field with the name of a keyword, as in
; string message = 1.
(block
  [
    (identifier)
    (keyword)
  ] @property
  .
  "=")

; The name of an option.
((keyword
  "option")
  .
  [
    (identifier) @property
    (list
      (element
        (identifier) @property))
  ])

(array
  (element
    .
    [
      (identifier) @property
      (list
        (element
          (identifier) @property))
    ]))

; A field of a message in the value of an option, as in { a: 1 }.
(block
  [
    (identifier)
    (keyword)
  ] @property
  .
  ":")

; The name that a definition makes.
((keyword
  [
    "enum"
    "extend"
    "message"
    "service"
  ])
  .
  (identifier) @type)

((keyword
  "oneof")
  .
  (identifier) @property)

; The values of an enum.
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
    "="))

; A method of a service, and the types of its request and its response.
((keyword
  "rpc")
  .
  (identifier) @function)

((keyword
  "rpc")
  .
  (identifier)
  .
  (list
    (element
      (identifier) @type)))

((keyword
  "returns")
  .
  (list
    (element
      (identifier) @type)))
