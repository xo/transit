; The highlights of the small ABAP grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword in lower case, if a pattern needs it. So
; a pattern such as (keyword "class") finds one keyword in any case. A name
; matches in any case too, so a pattern that finds a name by its text starts
; its regular expression with (?i). When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

; A comment of ABAP Doc, as in "! Returns the name.
((comment) @comment.documentation
  (#match? @comment.documentation "^\"!"))

(pragma) @attribute

[
  (string)
  (template)
] @string

(escape_sequence) @string.escape

(number) @number

(operator) @operator

(placeholder) @punctuation.special

[
  "."
  ","
  ":"
  "-"
  "->"
  "=>"
  "~"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
] @punctuation.bracket

(member
  "*" @operator)

; The braces of a {} in a string template.
(interpolation
  [
    "{"
    "}"
  ] @punctuation.special)

(identifier) @variable

(field_symbol) @variable.special

(keyword) @keyword

(keyword
  [
    "class"
    "class-events"
    "end-of-definition"
    "endclass"
    "endinterface"
    "interface"
    "type"
    "types"
  ]) @keyword.type

(keyword
  [
    "class-methods"
    "endform"
    "endfunction"
    "endmethod"
    "endmodule"
    "form"
    "function"
    "method"
    "methods"
    "module"
  ]) @keyword.function

(keyword
  [
    "case"
    "check"
    "cond"
    "else"
    "elseif"
    "endcase"
    "endif"
    "if"
    "switch"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "continue"
    "do"
    "enddo"
    "endloop"
    "endwhile"
    "loop"
    "until"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "exit"
    "return"
  ]) @keyword.return

(keyword
  [
    "catch"
    "cleanup"
    "endtry"
    "raise"
    "raising"
    "resume"
    "retry"
    "try"
  ]) @keyword.exception

(keyword
  "include") @keyword.import

(keyword
  [
    "and"
    "between"
    "in"
    "is"
    "new"
    "not"
    "or"
  ]) @keyword.operator

(keyword
  [
    "abstract"
    "class-data"
    "constants"
    "data"
    "deferred"
    "field-symbols"
    "final"
    "optional"
    "private"
    "protected"
    "public"
    "read-only"
    "redefinition"
    "statics"
  ]) @keyword.modifier

(keyword
  "initial") @constant.builtin

; A name before =, as in the arguments of a call. ABAP reserves no word, so
; the name can be the same as a keyword.
((keyword) @variable
  .
  (operator
    "="))

(call
  [
    (identifier)
    (keyword)
  ] @variable.parameter
  .
  (operator
    "="))

; An option of the format in a string template, as in { x WIDTH = 10 }.
(interpolation
  (keyword) @keyword
  .
  (operator
    "="))

(call
  name: (identifier) @function.call)

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.method.call))

; The name before =>, as in cl_demo=>run( ), is a class or an interface.
((identifier) @type
  .
  (member
    "=>"))

(member
  "=>"
  .
  (identifier) @constant)

((identifier) @variable.builtin
  (#match? @variable.builtin "^(?i)(me|super|sy|syst)$"))

((identifier) @boolean
  (#match? @boolean "^(?i)(abap_true|abap_false|abap_undefined)$"))

; The type of a declaration, as in TYPE i, TYPE REF TO cl_demo or
; TYPE TABLE OF mara.
((keyword
  [
    "like"
    "of"
    "type"
  ])
  .
  (identifier) @type)

((keyword
  [
    "line"
    "range"
    "table"
  ])
  .
  (keyword
    "of")
  .
  (identifier) @type)

((keyword
  "ref")
  .
  (keyword
    "to")
  .
  (identifier) @type)

((keyword
  "type")
  .
  (identifier) @type.builtin
  (#match? @type.builtin
    "^(?i)(b|c|d|decfloat16|decfloat34|f|i|int8|n|p|s|string|t|utclong|x|xstring)$"))

; The type of a constructor expression, as in NEW cl_demo( ) or
; CONV string( lv_x ).
((keyword
  [
    "cast"
    "cond"
    "conv"
    "corresponding"
    "exact"
    "filter"
    "new"
    "reduce"
    "ref"
    "switch"
    "value"
  ])
  .
  (call
    name: (identifier) @type))

; The name of a class or an interface, as in CLASS cl_demo DEFINITION.
((keyword
  [
    "class"
    "interface"
    "interfaces"
  ])
  .
  (identifier) @type)

((keyword
  "inheriting")
  .
  (keyword
    "from")
  .
  (identifier) @type)

((keyword
  "catch")
  .
  (identifier) @type)

((keyword
  "raising")
  .
  (identifier) @type)

((keyword
  "types")
  .
  (identifier) @type.definition)

; The name of a method, a form or a function module, as in METHOD run.
((keyword
  [
    "class-methods"
    "form"
    "function"
    "method"
    "methods"
    "module"
  ])
  .
  (identifier) @function)

((keyword
  [
    "class-methods"
    "methods"
  ])
  .
  ":"
  .
  (identifier) @function)

((keyword
  "perform")
  .
  (identifier) @function.call)

; The name of a program, as in REPORT zdemo.
((keyword
  [
    "function-pool"
    "include"
    "program"
    "report"
  ])
  .
  (identifier) @module)
