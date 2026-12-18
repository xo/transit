; The highlights of the small GraphQL grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt, and the same capture
; names as the fixture grammar graphql.
;
; The grammar reads a list of items, so the patterns find the parts of a
; definition from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "type") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(number) @number

(float) @float

((name) @boolean
  (#any-of? @boolean "true" "false"))

((name) @constant.builtin
  (#eq? @constant.builtin "null"))

(variable) @variable

(directive) @type

(keyword) @keyword

(spread
  "on" @keyword)

"=" @operator

[
  ":"
  "|"
  "&"
  ","
] @punctuation.delimiter

[
  "..."
  "!"
] @punctuation.special

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

; A field, or the key of an object value.
(block
  (name) @property)

; An argument, and an argument of a field of a type.
(list
  (name) @parameter
  .
  ":")

; A description of a definition, and of a field of a type.
(document
  (string) @comment)

(definition
  (block
    (string) @comment))

; The name of an operation and of a fragment, and a fragment spread.
(definition
  (keyword
    [
      "fragment"
      "mutation"
      "query"
      "subscription"
    ])
  .
  (name) @variable)

(spread
  (name) @variable)

; The variables of an operation and their types.
(definition
  (list
    (variable) @parameter))

(definition
  (list
    ":"
    .
    [
      (name) @type
      (array
        (name) @type)
    ]))

; The type of a fragment, as in fragment F on User or ... on User.
(definition
  (keyword
    "on")
  .
  (name) @type)

(spread
  "on"
  (name) @type)

; The name that a definition of a type makes, and the types that it
; implements or holds.
(definition
  (keyword
    [
      "enum"
      "input"
      "interface"
      "scalar"
      "type"
      "union"
    ])
  .
  (name) @type)

(definition
  (keyword
    "implements")
  .
  (name) @type)

(definition
  "&"
  .
  (name) @type)

(definition
  "="
  .
  (name) @type)

(definition
  "|"
  .
  (name) @type)

; The types of the fields of a type, and of their arguments.
(definition
  (keyword
    [
      "input"
      "interface"
      "schema"
      "type"
    ])
  (block
    ":"
    .
    [
      (name) @type
      (array
        (name) @type)
      (array
        (array
          (name) @type))
    ]))

(definition
  (keyword
    [
      "directive"
      "interface"
      "type"
    ])
  [
    (list
      ":"
      .
      [
        (name) @type
        (array
          (name) @type)
      ])
    (block
      (list
        ":"
        .
        [
          (name) @type
          (array
            (name) @type)
        ]))
  ])

; The places where a directive can go.
(definition
  (keyword
    "directive")
  (name) @type.builtin)
