; The highlights of the small ANTLR grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; rule from the order of the items. A node keyword holds an anonymous node
; with the name of the keyword, so a pattern such as (keyword "grammar")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

((comment) @comment.documentation
  (#match? @comment.documentation "^/\\*\\*[^/]"))

(string) @string

(char_set) @string.regexp

(escape_sequence) @string.escape

(number) @number

(operator) @operator

[
  ","
  ";"
  ":"
  "::"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

"@" @punctuation.special

(variable) @variable

; A reference to a parser rule, and a reference to a token.
(rule_ref) @variable

(token_ref) @constant

((token_ref) @constant.builtin
  (#eq? @constant.builtin "EOF"))

(keyword) @keyword

(keyword
  "import") @keyword.import

(keyword
  [
    "fragment"
    "private"
    "protected"
    "public"
  ]) @keyword.modifier

(keyword
  "returns") @keyword.return

(keyword
  "throws") @keyword.exception

; The handlers after a rule, as in catch [E e] {...}.
((keyword) @keyword.exception
  (#any-of? @keyword.exception "catch" "finally"))

; The name of a rule in its definition.
(rule_name
  [
    (rule_ref)
    (token_ref)
  ] @function)

; The name of a grammar, of an imported grammar and of a mode.
((keyword
  "grammar")
  .
  (rule_name
    [
      (rule_ref)
      (token_ref)
    ] @type))

((keyword
  [
    "import"
    "mode"
  ])
  .
  (rule_name
    [
      (rule_ref)
      (token_ref)
    ] @module))

; The name of an action, as in @header or in @parser::members.
("@"
  .
  (rule_ref) @attribute)

("::"
  .
  (rule_ref) @attribute)

; The name of an alternative, as in # Add.
(label
  "#" @punctuation.special)

(label
  [
    (rule_ref)
    (token_ref)
  ] @label)

; A label of an element, as in e=expr or ids+=ID.
((rule_ref) @variable.parameter
  .
  (operator
    [
      "="
      "+="
    ]))

; An option of a grammar, of a rule or of an element, as in <assoc=right>.
(block
  (rule_ref) @property
  .
  (operator
    "="))

((operator
  "<")
  .
  (rule_ref) @property)

(block
  (rule_ref) @boolean
  (#any-of? @boolean "true" "false"))

; The commands of a lexer rule, as in -> type(ID), channel(HIDDEN).
((operator
  "->")
  .
  [
    (rule_ref)
    (keyword)
  ] @function.builtin
  (#any-of? @function.builtin
    "channel" "mode" "more" "popMode" "pushMode" "skip" "type"))

(","
  .
  [
    (rule_ref)
    (keyword)
  ] @function.builtin
  (#any-of? @function.builtin
    "channel" "mode" "more" "popMode" "pushMode" "skip" "type"))
