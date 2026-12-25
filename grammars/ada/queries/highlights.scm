; The highlights of the small Ada grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword in lower case, so a pattern
; such as (keyword "package") finds one keyword in any case. A name matches
; in any case too, so a pattern that finds a name by its text starts its
; regular expression with (?i). When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

(string) @string

(character) @character

(number) @number

(attribute) @attribute

(operator) @operator

[
  ","
  ";"
  ":"
  "."
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "'("
  "<<"
  ">>"
] @punctuation.bracket

(identifier) @variable

(keyword) @keyword

(keyword
  "return") @keyword.return

(keyword
  [
    "case"
    "else"
    "elsif"
    "if"
    "select"
    "then"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "exit"
    "for"
    "goto"
    "loop"
    "parallel"
    "reverse"
    "until"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "entry"
    "function"
    "procedure"
  ]) @keyword.function

(keyword
  [
    "array"
    "interface"
    "protected"
    "record"
    "subtype"
    "task"
    "type"
  ]) @keyword.type

(keyword
  [
    "use"
    "with"
  ]) @keyword.import

(keyword
  [
    "abs"
    "and"
    "in"
    "mod"
    "new"
    "not"
    "or"
    "rem"
    "xor"
  ]) @keyword.operator

(keyword
  [
    "abstract"
    "access"
    "aliased"
    "constant"
    "limited"
    "out"
    "overriding"
    "private"
    "synchronized"
    "tagged"
  ]) @keyword.modifier

(keyword
  [
    "exception"
    "raise"
  ]) @keyword.exception

(keyword
  "pragma") @keyword.directive

(keyword
  "null") @constant.builtin

(call
  name: (identifier) @function.call)

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.call))

(qualified
  type: (identifier) @type)

(label
  (identifier) @label)

((identifier) @boolean
  (#match? @boolean "^(?i)(true|false)$"))

; The type of a declaration, after : and the mode of a parameter, as in
; X : Integer, X : in out Integer or X : constant String (1 .. 3).
(":"
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

(":"
  .
  (keyword
    [
      "access"
      "aliased"
      "constant"
      "in"
      "out"
    ])
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

(":"
  .
  (keyword
    "in")
  .
  (keyword
    "out")
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

; The type after new or of, as in is new Integer or
; array (1 .. 3) of Float.
((keyword
  [
    "new"
    "of"
  ])
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

; The type of the result of a function.
((keyword
  "function")
  .
  [
    (identifier)
    (call)
  ]
  .
  (keyword
    "return")
  .
  (identifier) @type)

((keyword
  "function")
  .
  (string)
  .
  (list)
  .
  (keyword
    "return")
  .
  (identifier) @type)

; The types of the package Standard.
((identifier) @type.builtin
  (#match? @type.builtin
    "^(?i)(boolean|character|duration|float|integer|long_float|long_integer|long_long_float|long_long_integer|natural|positive|short_integer|string|wide_character|wide_string|wide_wide_character|wide_wide_string)$"))

; The name of a package or a library unit, as in package body Shapes or
; with Ada.Text_IO.
((keyword
  [
    "body"
    "package"
    "use"
    "with"
  ])
  .
  (identifier) @module)

((keyword
  [
    "body"
    "package"
    "use"
    "with"
  ])
  .
  (identifier)
  .
  (member
    (identifier) @module))

((keyword
  [
    "body"
    "package"
    "use"
    "with"
  ])
  .
  (identifier)
  .
  (member)
  .
  (member
    (identifier) @module))

; An aspect, as in with Pre => X > 0, Post => Y > 0.
((keyword
  "with")
  .
  (identifier) @attribute
  .
  (operator
    "=>"))

(","
  .
  (identifier) @attribute
  .
  (operator
    "=>"))

; The name of a pragma, as in pragma Pure or pragma Assert (X > 0).
((keyword
  "pragma")
  .
  [
    (identifier) @attribute
    (call
      name: (identifier) @attribute)
  ])

; The name of a type, as in type Color is (Red, Green) or task Worker.
((keyword
  [
    "subtype"
    "type"
  ])
  .
  [
    (identifier) @type.definition
    (call
      name: (identifier) @type.definition)
  ])

((keyword
  [
    "protected"
    "task"
  ])
  .
  (identifier) @type.definition)

((keyword
  [
    "protected"
    "task"
  ])
  .
  (keyword
    "body")
  .
  (identifier) @type.definition)

; The name of a subprogram, as in procedure Run or
; function "+" (A, B : T) return T, and the name after end.
((keyword
  [
    "accept"
    "entry"
    "function"
    "procedure"
  ])
  .
  [
    (identifier) @function
    (string) @function
    (call
      name: (identifier) @function)
  ])

((keyword
  "end")
  .
  (identifier) @function)

; The first parameter of each part of a declaration of parameters, as in
; procedure Swap (A, B : in out Integer; C : Integer).
((keyword
  [
    "accept"
    "entry"
    "function"
    "procedure"
  ])
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

((keyword
  [
    "accept"
    "entry"
    "function"
    "procedure"
  ])
  .
  (call
    (element
      ";"
      .
      (identifier) @variable.parameter)))

; A named association, as in Open (File => F, Mode => In_File).
(element
  .
  (identifier) @variable.parameter
  .
  (operator
    "=>"))

; The label of a loop or a block, as in Outer : for I in 1 .. 3 loop or
; exit Outer.
((identifier) @label
  .
  ":"
  .
  (keyword
    [
      "begin"
      "declare"
      "for"
      "loop"
      "while"
    ]))

((keyword
  [
    "exit"
    "goto"
  ])
  .
  (identifier) @label)
