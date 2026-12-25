; The highlights of the small Standard ML grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "val")
; finds one keyword. A node operator holds an anonymous node for each
; reserved operator, such as "=>". When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(char) @character

(number) @number

((number) @number.float
  (#match? @number.float "^~?[0-9_]+[.eE]"))

(boolean) @boolean

(operator) @operator

(operator
  [
    ":"
    ":>"
    "|"
    "=>"
    "->"
    "."
  ]) @punctuation.delimiter

(operator
  "...") @character.special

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

((identifier) @function.builtin
  (#any-of? @function.builtin
    "app" "ceil" "chr" "concat" "explode" "floor" "foldl" "foldr" "hd"
    "ignore" "implode" "length" "map" "not" "null" "ord" "print" "ref" "rev"
    "round" "size" "str" "substring" "tl" "trunc" "use" "valOf"))

((identifier) @constant.builtin
  (#eq? @constant.builtin "nil"))

((identifier) @type.builtin
  (#any-of? @type.builtin
    "bool" "char" "exn" "int" "string" "unit" "word"))

((identifier) @keyword.operator
  (#any-of? @keyword.operator "div" "mod" "o"))

(constructor) @constructor

(type_variable) @type.parameter

(selector) @variable.member

(qualified
  (module) @module)

(qualified
  (identifier) @function.call)

(keyword) @keyword

(keyword
  [
    "fn"
    "fun"
  ]) @keyword.function

(keyword
  [
    "abstype"
    "datatype"
    "eqtype"
    "type"
    "withtype"
  ]) @keyword.type

(keyword
  [
    "case"
    "else"
    "if"
    "then"
  ]) @keyword.conditional

(keyword
  [
    "do"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "include"
    "open"
  ]) @keyword.import

(keyword
  [
    "exception"
    "handle"
    "raise"
  ]) @keyword.exception

(keyword
  [
    "andalso"
    "op"
    "orelse"
  ]) @keyword.operator

; The name of a structure, a signature or a functor.
(source_file
  (keyword
    [
      "functor"
      "include"
      "open"
      "signature"
      "structure"
    ])
  .
  [
    (constructor) @module
    (identifier) @module
    (qualified) @module
  ])

(element
  (keyword
    [
      "open"
      "structure"
    ])
  .
  (constructor) @module)

; The name of an exception.
(source_file
  (keyword
    [
      "exception"
      "raise"
    ])
  .
  (constructor) @type)

; The type after its argument, as in 'a list.
(_
  (type_variable)
  .
  (identifier) @type)

; The name of a type, as in type t or datatype 'a tree.
(source_file
  (keyword
    [
      "abstype"
      "datatype"
      "eqtype"
      "type"
      "withtype"
    ])
  .
  (identifier) @type.definition)

(source_file
  (keyword
    [
      "abstype"
      "datatype"
      "eqtype"
      "type"
      "withtype"
    ])
  .
  [
    (type_variable)
    (list)
  ]
  .
  (identifier) @type.definition)

; The type after a colon, an arrow or of, as in x : t or A of t.
(_
  (operator
    [
      ":"
      ":>"
      "->"
    ])
  .
  [
    (identifier) @type
    (constructor) @type
    (qualified
      (identifier) @type)
  ])

(_
  (keyword
    "of")
  .
  [
    (identifier) @type
    (qualified
      (identifier) @type)
  ]
  .
  (operator)?
  .
  (identifier)? @type)

; The name of a function, as in fun f x or and g y.
(_
  (keyword
    "fun")
  .
  (identifier) @function)

(_
  (keyword
    "fun")
  .
  (type_variable)
  .
  (identifier) @function)

(_
  (keyword
    "and")
  .
  (identifier) @function
  .
  [
    (array)
    (constructor)
    (identifier)
    (list)
    (object)
  ])

; The next clause of a function, as in | f (x :: xs) = 1.
(_
  (operator
    "|")
  .
  (identifier) @function
  .
  [
    (array)
    (constructor)
    (identifier)
    (list)
    (number)
    (object)
    (string)
  ])

; A name that holds a function, as in val f = fn x => x.
(_
  (keyword
    "val")
  .
  (keyword
    "rec")?
  .
  (identifier) @function
  .
  (operator
    "=")
  .
  (keyword
    "fn"))

; The parameter of a function, as in fn x =>.
(_
  (keyword
    "fn")
  .
  (identifier) @variable.parameter
  (#not-eq? @variable.parameter "_"))

; A field of a record, as in {name = "a"} or {name : string}.
(object
  (element
    .
    (identifier) @variable.member))
