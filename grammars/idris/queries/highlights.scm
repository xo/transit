; The highlights of the small Idris 2 grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "data")
; finds one keyword. A node operator holds an anonymous node for each
; reserved operator, such as ":". When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

(doc_comment) @comment.documentation

[
  (string)
  (raw_string)
] @string

(escape_sequence) @string.escape

(interpolation
  [
    "\\{"
    "}"
  ] @punctuation.special)

(char) @character

(number) @number

((number) @number.float
  (#match? @number.float "^[0-9][0-9_]*[.]"))

(operator) @operator

(operator
  [
    ":"
    "="
    "|"
    "->"
    "=>"
    "\\"
    ".."
  ]) @punctuation.delimiter

(infix) @operator

(hole) @character.special

(directive) @keyword.directive

[
  ","
  ";"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
] @punctuation.bracket

(object
  [
    "{"
    "}"
  ] @punctuation.bracket)

(identifier) @variable

((identifier) @character.special
  (#eq? @character.special "_"))

(constructor) @constructor

((constructor) @boolean
  (#any-of? @boolean "True" "False"))

((constructor) @type.builtin
  (#any-of? @type.builtin
    "Bits16" "Bits32" "Bits64" "Bits8" "Char" "Double" "Int" "Int16" "Int32"
    "Int64" "Int8" "Integer" "String" "Type"))

(accessor) @variable.member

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
    "namespace"
  ]) @keyword.import

(keyword
  [
    "data"
    "interface"
    "record"
  ]) @keyword.type

(keyword
  [
    "auto"
    "covering"
    "default"
    "export"
    "implicit"
    "partial"
    "private"
    "public"
    "total"
  ]) @keyword.modifier

; The name of a module, as in module Main, import public Data.Vect or
; namespace Inner.
(source_file
  (keyword
    [
      "import"
      "module"
      "namespace"
    ])
  .
  [
    (constructor) @module
    (qualified
      (constructor) @module)
  ])

(source_file
  (keyword
    "import")
  .
  (keyword
    "public")
  .
  [
    (constructor) @module
    (qualified
      (constructor) @module)
  ])

; The word as, as in import Data.Vect as V. It is not reserved.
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

; The name of a type, as in data Shape, record Point or interface Show a.
(source_file
  (keyword
    [
      "data"
      "implementation"
      "interface"
      "record"
    ])
  .
  [
    (constructor) @type
    (qualified
      (constructor) @type)
  ])

; The constructor of a record, as in constructor MkPoint.
(source_file
  (identifier) @keyword
  .
  (constructor)
  (#eq? @keyword "constructor"))

; The types in a type signature, as in x : Nat -> Maybe Nat.
(source_file
  (operator
    [
      ":"
      "->"
      "=>"
    ])
  .
  [
    (constructor) @type
    (qualified
      (constructor) @type)
  ]
  (#not-any-of? @type
    "Bits16" "Bits32" "Bits64" "Bits8" "Char" "Double" "Int" "Int16" "Int32"
    "Int64" "Int8" "Integer" "String" "Type"))

(element
  (operator
    [
      ":"
      "->"
      "=>"
    ])
  .
  [
    (constructor) @type
    (qualified
      (constructor) @type)
  ]
  (#not-any-of? @type
    "Bits16" "Bits32" "Bits64" "Bits8" "Char" "Double" "Int" "Int16" "Int32"
    "Int64" "Int8" "Integer" "String" "Type"))

; The name in a type signature, as in area : Shape -> Double.
(source_file
  (identifier) @function
  .
  (operator
    ":"))

; An operator in a type signature, as in (++) : List a -> List a -> List a.
(source_file
  (list
    (element
      .
      (operator) @function
      .))
  .
  (operator
    ":"))

; The names of the arguments, as in (x : Nat) or {0 n, m : Nat}.
(element
  (identifier)+ @variable.parameter
  .
  (operator
    ":"))

; A field of a record, as in { width := 1 }.
(object
  (element
    .
    (identifier) @variable.member
    .
    (operator
      [
        ":="
        "="
      ])))
