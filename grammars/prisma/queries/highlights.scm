; The highlights of the small Prisma grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, and a block holds one node line for
; each line. So the patterns find the parts of a block from the order of
; the items, such as the name of a field at the start of a line. A node
; keyword holds an anonymous node with the name of the keyword, so a
; pattern such as (keyword "model") finds one keyword. When two patterns
; capture one node, the last one counts, so a pattern for a place comes
; after the pattern for the node.

(comment) @comment

(doc_comment) @comment.documentation

(string) @string

(escape_sequence) @string.escape

(number) @number

[
  "="
  "?"
  "!"
] @operator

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
] @punctuation.bracket

(identifier) @variable

(keyword) @keyword

(keyword
  [
    "enum"
    "model"
    "type"
    "view"
  ]) @keyword.type

(attribute
  name: (attribute_name) @attribute)

(call
  name: (identifier) @function.call)

; A name in the style of a type, as in User, and a name in capitals, as in
; the value USER of an enum.
((identifier) @type
  (#match? @type "^[A-Z][A-Za-z0-9_]*$"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

; The name of a block, as in model User or datasource db.
((keyword)
  .
  (identifier) @type)

; The name of a field or of a setting at the start of a line, and a field
; with the name of a keyword, as in type String. The type of a field comes
; after its name.
(line
  .
  [
    (identifier)
    (keyword)
  ] @property)

(line
  .
  [
    (identifier)
    (keyword)
  ]
  .
  (identifier) @type)

; The value of an enum, as in USER.
((keyword
  "enum")
  .
  (identifier)
  .
  (block
    (line
      .
      (identifier) @constant)))

; The name of an argument, as in fields: [authorId].
(element
  .
  (identifier) @variable.parameter
  .
  ":")

; The scalar types of Prisma.
((identifier) @type.builtin
  (#any-of? @type.builtin
    "BigInt" "Boolean" "Bytes" "DateTime" "Decimal" "Float" "Int" "Json"
    "String" "Unsupported"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#eq? @constant.builtin "null"))
