; The highlights of the small Elm grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "type")
; finds one keyword. A node operator holds an anonymous node for each
; reserved operator, such as ":". When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

; A doc comment, as in {-| ... -}.
((comment) @comment.documentation
  (#match? @comment.documentation "^\\{-\\|"))

(string) @string

(escape_sequence) @string.escape

(char) @character

(number) @number

((number) @number.float
  (#match? @number.float "^[0-9]+[.eE]"))

(operator) @operator

(operator
  [
    ":"
    "="
    "|"
    "->"
    "\\"
    ".."
  ]) @punctuation.delimiter

(operator
  "_") @character.special

"," @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(identifier) @variable

(constructor) @constructor

((constructor) @boolean
  (#any-of? @boolean "True" "False"))

(qualified
  (module) @module)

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
    "as"
    "exposing"
    "import"
    "module"
  ]) @keyword.import

(keyword
  [
    "alias"
    "type"
  ]) @keyword.type

; The name of a module, as in module Main exposing (main) or import Html.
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

(source_file
  (keyword
    "as")
  .
  (constructor) @module)

; The name of a type, as in type Msg or type alias Model.
(source_file
  (keyword
    [
      "alias"
      "type"
    ])
  .
  (constructor) @type)

; The types in a type annotation, as in view : Model -> Html Msg.
(source_file
  (operator
    [
      ":"
      "->"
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
      ":"
      "->"
    ])
  .
  [
    (constructor) @type
    (qualified
      (constructor) @type)
  ])

; The name in a type annotation, as in view : Model -> Html Msg.
(source_file
  (identifier) @function
  .
  (operator
    ":"))

; A field of a record, as in { count = 0 } or { count : Int }.
(object
  (element
    .
    (identifier) @variable.member
    .
    (operator
      [
        ":"
        "="
      ])))

; A function of a qualified name, as in List.map.
(qualified
  (identifier) @function.call)
