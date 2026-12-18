; The highlights of the small Haskell grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "data")
; finds one keyword. A node operator holds an anonymous node for each
; reserved operator, such as "::". When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

; A comment of Haddock, as in -- | or {-|.
((comment) @comment.documentation
  (#match? @comment.documentation "^(--+ *[|^]|\\{-[|^])"))

(pragma) @keyword.directive

(string) @string

(escape_sequence) @string.escape

(char) @character

(number) @number

((number) @number.float
  (#match? @number.float "^[0-9][0-9_]*[.eE]"))

(operator) @operator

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

((constructor) @boolean
  (#any-of? @boolean "True" "False"))

(qualified
  (module) @module)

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
    "import"
    "module"
  ]) @keyword.import

(keyword
  [
    "data"
    "family"
    "newtype"
    "type"
  ]) @keyword.type

; The name of a module, as in module Main or import Data.List.
(source_file
  (keyword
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

; import qualified Data.Map as M hiding (x).
(source_file
  (keyword
    "import")
  .
  (identifier) @keyword.import
  .
  [
    (constructor) @module
    (qualified
      (constructor) @module)
  ]
  (#eq? @keyword.import "qualified"))

(source_file
  [
    (constructor)
    (qualified)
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

; The name of a type, as in data Shape or class Eq a.
(source_file
  (keyword
    [
      "class"
      "data"
      "family"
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

; The type after :: or =>, as in x :: Int.
(source_file
  (operator
    [
      "::"
      "=>"
    ])
  .
  [
    (constructor) @type
    (qualified
      (constructor) @type)
  ])

(element
  (operator
    [
      "::"
      "=>"
    ])
  .
  [
    (constructor) @type
    (qualified
      (constructor) @type)
  ])

; The name in a type signature, as in area :: Shape -> Double.
(source_file
  (identifier) @function
  .
  (operator
    "::"))

; A field of a record, as in { width :: Double }.
(object
  (element
    .
    (identifier) @variable.member
    .
    (operator
      "::")))
