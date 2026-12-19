; The highlights of the small Thrift grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; definition from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "struct")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(doc_comment) @comment.documentation

(string) @string

(escape_sequence) @string.escape

(number) @number

[
  "="
  "*"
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

(keyword) @keyword

(keyword
  [
    "include"
    "cpp_include"
  ]) @keyword.import

(keyword
  [
    "enum"
    "exception"
    "senum"
    "struct"
    "typedef"
    "union"
  ]) @keyword.type

(keyword
  [
    "oneway"
    "optional"
    "required"
  ]) @keyword.modifier

(keyword
  "throws") @keyword.exception

(keyword
  "void") @type.builtin

; A name in the style of a type, as in Work, and a name in capitals, as in
; MAX_LEN.
((identifier) @type
  (#match? @type "^[A-Z][A-Z0-9_]*[a-z][A-Za-z0-9_.]*$"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

; The name of a definition, as in struct Work, and the type that a service
; extends.
((keyword
  [
    "enum"
    "exception"
    "senum"
    "service"
    "struct"
    "union"
  ])
  .
  (identifier) @type)

((keyword
  "extends")
  .
  (identifier) @type)

; The name of a type that typedef makes, as in typedef i32 MyInteger.
((keyword
  "typedef")
  .
  [
    (identifier)
    (type_arguments)
  ]
  .
  (identifier) @type.definition)

; The name of a constant, as in const i32 MAX = 10.
(source_file
  (identifier) @constant
  .
  "=")

; The namespace after namespace, as in namespace go tutorial.api.
((keyword
  "namespace")
  .
  (identifier)
  .
  (identifier) @module)

((keyword
  "namespace")
  .
  "*"
  .
  (identifier) @module)

; A field of a struct, as in 1: required string name = "x". The type comes
; before the name, and the name comes before =, a comma, a semicolon, the
; brace or the id of the next field.
(block
  (identifier) @type
  .
  (identifier))

(block
  (identifier) @property
  .
  [
    ","
    ";"
    "="
    "}"
  ])

(block
  (identifier) @property
  .
  (number))

; A value of an enum, as in ADD = 1.
((keyword
  "enum")
  .
  (identifier)
  .
  (block
    (identifier) @constant))

; A function of a service, its return type and its parameters, as in
; i32 add(1: i32 a, 2: i32 b) throws (1: Error e).
(call
  name: (identifier) @function)

(block
  (identifier) @type
  .
  (call))

; The type of a parameter is not a capture of the same pattern, because a
; later pattern that captures the type would remove the whole match.
[
  (call
    (element
      (identifier)
      .
      (identifier) @variable.parameter .))
  ((keyword
    "throws")
    .
    (list
      (element
        (identifier)
        .
        (identifier) @variable.parameter .)))
]

; An annotation, as in (go.tag = "x").
(list
  (element
    .
    (identifier) @attribute
    .
    (string)))

; The base types and the container types of Thrift.
((identifier) @type.builtin
  (#any-of? @type.builtin
    "binary" "bool" "byte" "double" "i8" "i16" "i32" "i64" "list" "map" "set"
    "slist" "string" "uuid"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))
