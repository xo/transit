; The highlights of the small Erlang grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads each form as a list of items, so the patterns find the
; parts of a form from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "case") finds one keyword. A node operator holds an anonymous
; node for each operator, such as ":". When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(format) @string.special

(char) @character

(number) @number

((number) @number.float
  (#match? @number.float "^[0-9_]+\\."))

[
  (atom)
  (quoted_atom)
] @string.special.symbol

((atom) @boolean
  (#any-of? @boolean "true" "false"))

(variable) @variable

(macro) @constant.macro

(operator) @operator

[
  ","
  ";"
  "."
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
  "<<"
  ">>"
] @punctuation.bracket

(record
  "#" @punctuation.special)

(record
  name: (_) @type)

(record
  (field) @variable.member)

(record
  (object
    (element
      .
      (atom) @variable.member)))

(keyword) @keyword

(keyword
  "fun") @keyword.function

(keyword
  [
    "case"
    "if"
    "maybe"
    "of"
    "receive"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "after"
    "catch"
    "try"
  ]) @keyword.exception

(keyword
  [
    "and"
    "andalso"
    "band"
    "bnot"
    "bor"
    "bsl"
    "bsr"
    "bxor"
    "div"
    "not"
    "or"
    "orelse"
    "rem"
    "xor"
  ]) @keyword.operator

(call
  name: (_) @function.call)

((call
  name: (atom) @function.builtin)
  (#any-of? @function.builtin
    "abs" "apply" "atom_to_list" "binary_to_list" "element" "error" "exit"
    "hd" "integer_to_list" "is_atom" "is_binary" "is_function" "is_integer"
    "is_list" "is_map" "is_number" "is_pid" "is_tuple" "length"
    "list_to_atom" "list_to_binary" "make_ref" "node" "self" "setelement"
    "size" "spawn" "spawn_link" "throw" "tl" "tuple_size"))

; The module of a remote call, as in io:format().
(form
  (atom) @module
  .
  (operator
    ":")
  .
  (call))

(element
  (atom) @module
  .
  (operator
    ":")
  .
  (call))

; An attribute, as in -module(m) or -export([f/1]).
(attribute
  "-" @keyword.directive)

(attribute
  name: [
    (atom) @keyword.directive
    (keyword) @keyword.directive
    (call
      name: (atom) @keyword.directive)
  ])

(attribute
  name: (call
    name: (atom) @keyword.directive
    .
    (element
      .
      (atom) @module))
  (#any-of? @keyword.directive "module" "behaviour" "behavior" "import"))

(attribute
  name: (call
    name: (atom) @keyword.directive
    .
    (element
      .
      (atom) @type))
  (#any-of? @keyword.directive "record" "type" "opaque"))

(attribute
  name: (call
    name: (atom) @keyword.directive
    .
    (element
      .
      [
        (variable) @constant.macro
        (atom) @constant.macro
        (call
          name: (_) @constant.macro)
      ]))
  (#eq? @keyword.directive "define"))

; The name of a function, at the start of a form or of a clause.
(form
  .
  (call
    name: (atom) @function))

(form
  ";"
  .
  (call
    name: (atom) @function))

; The name and the type of a spec, as in -spec f(x()) -> float(). The
; highlighter drops each later capture of a match when a later pattern
; captures the first node of the match, so one pattern captures both.
(form
  (attribute
    name: (atom) @keyword.directive)
  .
  (call
    name: (atom) @function)
  ((operator
    "->")
    .
    (call
      name: (atom) @type))?
  (#any-of? @keyword.directive "spec" "callback"))

; The name of a type, as in -type t() :: integer().
(form
  (attribute
    name: (atom) @keyword.directive)
  .
  (call
    name: (atom) @type)
  (#any-of? @keyword.directive "type" "opaque"))
