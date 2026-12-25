; The highlights of the small PureScript grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "data") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

; A comment of the documentation, as in -- | Returns the name.
((comment) @comment.documentation
  (#match? @comment.documentation "^-- *[|]"))

[
  (string)
  (raw_string)
] @string

(escape_sequence) @string.escape

(char) @character

(number) @number

((number) @number.float
  (#match? @number.float "^[0-9][0-9_]*[.eE]"))

(boolean) @boolean

(operator) @operator

(operator
  [
    ":"
    "."
  ]) @punctuation.delimiter

(infix) @operator

[
  ","
  ";"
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

((identifier) @character.special
  (#eq? @character.special "_"))

(constructor) @constructor

(qualified
  (module) @module)

(qualified
  (identifier) @function.call)

; A block of a module, as in Ix.do.
((qualified
  (identifier) @keyword)
  (#any-of? @keyword "ado" "do"))

(accessor) @variable.member

(keyword) @keyword

(keyword
  [
    "case"
    "else"
    "if"
    "of"
    "then"
  ]) @keyword.conditional

(keyword
  [
    "foreign"
    "import"
    "module"
  ]) @keyword.import

(keyword
  [
    "class"
    "data"
    "newtype"
    "type"
  ]) @keyword.type

; The name of a module, as in module Main or import Data.Map.
((keyword
  [
    "import"
    "module"
  ])
  .
  [
    (constructor) @module
    (qualified
      (constructor) @module)
  ])

; import Data.Map as Map, and import Prelude hiding (div).
(source_file
  [
    (constructor)
    (qualified)
    (list)
  ]
  .
  (identifier) @keyword.import
  .
  (constructor) @module
  (#eq? @keyword.import "as"))

(source_file
  (identifier) @keyword.import
  .
  (list)
  (#eq? @keyword.import "hiding"))

; The word role in type role Foo nominal.
((keyword
  "type")
  .
  (identifier) @keyword.type
  .
  (constructor) @type
  (#eq? @keyword.type "role"))

; The name of a type, as in data Shape or derive instance Eq Shape.
((keyword
  [
    "class"
    "data"
    "instance"
    "newtype"
    "type"
  ])
  .
  [
    (constructor) @type
    (qualified
      (constructor) @type)
  ])

; The type after ::, => or the dot of forall, as in x :: Int.
((operator
  [
    "::"
    "=>"
    "."
    "∷"
    "⇒"
  ])
  .
  [
    (constructor) @type
    (qualified
      (constructor) @type)
  ])

; The name in a type signature, as in area :: Shape -> Number.
(source_file
  (identifier) @function
  .
  (operator
    [
      "::"
      "∷"
    ]))

; A field of a record or a row, as in { width :: Number }, { width: 1 } or
; user { width = 1 }.
(record
  (element
    .
    (identifier) @variable.member
    .
    (operator
      [
        "::"
        ":"
        "="
        "∷"
      ])))

(list
  (element
    .
    (identifier) @variable.member
    .
    (operator
      [
        "::"
        "∷"
      ])))
