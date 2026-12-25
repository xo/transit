; The highlights of the small FreeMarker grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items in a tag, so the patterns find the parts
; of a tag from the order of the items. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

(block_tag) @keyword

(directive
  [
    "<#"
    "</#"
    ">"
    "/>"
    "[#"
    "[/#"
    "]"
    "/]"
  ] @punctuation.special)

(macro_call
  [
    "<@"
    "</@"
    ">"
    "/>"
    "[@"
    "[/@"
    "]"
    "/]"
  ] @punctuation.special)

(interpolation
  [
    "${"
    "#{"
    "[="
    "]"
    "}"
  ] @punctuation.special)

(string) @string

(raw_string) @string

(escape_sequence) @string.escape

(number) @number

[
  (operator)
  "="
] @operator

[
  ","
  ";"
  ":"
  "."
  "?"
] @punctuation.delimiter

[
  "("
  ")"
] @punctuation.bracket

(array
  [
    "["
    "]"
  ] @punctuation.bracket)

(hash
  [
    "{"
    "}"
  ] @punctuation.bracket)

(identifier) @variable

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @keyword.operator
  (#any-of? @keyword.operator "gt" "gte" "lt" "lte" "in" "using"))

((identifier) @keyword
  (#eq? @keyword "as"))

(special_variable) @variable.builtin

(call
  name: (identifier) @function.call)

(member
  (identifier) @variable.member)

(member
  (call
    name: (identifier) @function.method.call))

(built_in
  (identifier) @function.builtin)

(built_in
  (call
    name: (identifier) @function.builtin))

(attribute
  (identifier) @attribute)

; The name of a macro comes first, as in <@menu items=x />. The name of a
; library can come before it, as in <@form.input />.
(macro_call
  .
  (identifier) @function.call)

(macro_call
  .
  (call
    name: (identifier) @function.call))

(directive_name) @keyword

((directive_name) @keyword.conditional
  (#any-of? @keyword.conditional
    "if" "elseif" "elseIf" "else" "switch" "case" "default" "on"))

((directive_name) @keyword.repeat
  (#any-of? @keyword.repeat
    "list" "items" "sep" "break" "continue" "foreach" "forEach"))

((directive_name) @keyword.import
  (#any-of? @keyword.import "import" "include" "ftl"))

((directive_name) @keyword.function
  (#any-of? @keyword.function "macro" "function"))

((directive_name) @keyword.return
  (#eq? @keyword.return "return"))

((directive_name) @keyword.exception
  (#any-of? @keyword.exception "attempt" "recover" "stop"))

; The name of a macro or of a function, as in <#macro menu items>.
(directive
  (directive_name) @keyword.function
  .
  (identifier) @function
  (#any-of? @keyword.function "macro" "function"))
