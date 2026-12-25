; The highlights of the small Velocity grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; A node directive_name holds an anonymous node with the name of the
; directive, so a pattern such as (directive_name "#if") finds one directive.
; When two patterns capture one node, the last one counts.

(comment) @comment

(raw_block
  [
    "#[["
    "]]#"
  ] @punctuation.special)

(string) @string

(escape_sequence) @string.escape

(number) @number

(operator) @operator

[
  ","
  ":"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
] @punctuation.bracket

(map
  [
    "{"
    "}"
  ] @punctuation.bracket)

(reference
  [
    "${"
    "$!{"
    "}"
  ] @punctuation.special)

(identifier) @variable

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#eq? @constant.builtin "null"))

((identifier) @keyword.operator
  (#any-of? @keyword.operator
    "in" "and" "or" "not" "eq" "ne" "lt" "gt" "le" "ge"))

(variable) @variable

; The objects that Velocity itself makes.
((variable) @variable.builtin
  (#any-of? @variable.builtin
    "$foreach" "$velocityCount" "$velocityHasNext" "$bodyContent"
    "$!bodyContent" "$template" "$macro" "$evaluate" "$define"))

(member) @variable.member

((member) @function.method.call
  .
  (arguments))

(macro_name) @function.call

(directive_name) @keyword

(directive_name
  [
    "#if"
    "#{if}"
    "#elseif"
    "#{elseif}"
    "#else"
    "#{else}"
  ]) @keyword.conditional

(directive_name
  [
    "#foreach"
    "#{foreach}"
    "#break"
    "#{break}"
  ]) @keyword.repeat

(directive_name
  [
    "#include"
    "#{include}"
    "#parse"
    "#{parse}"
  ]) @keyword.import

(directive_name
  [
    "#macro"
    "#{macro}"
  ]) @keyword.function

; The name of a macro, as in #macro(button $label).
(directive
  (directive_name
    [
      "#macro"
      "#{macro}"
    ])
  .
  "("
  .
  (identifier) @function)
