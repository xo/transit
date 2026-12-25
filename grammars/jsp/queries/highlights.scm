; The highlights of the small grammar of Java Server Pages. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so a pattern for a
; place comes after the pattern for the node.

(comment) @comment

[
  "<%"
  "<%="
  "<%!"
  "<%@"
  "%>"
] @punctuation.special

(expression
  [
    "${"
    "#{"
    "}"
  ] @punctuation.special)

(string) @string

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

(identifier) @variable

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#eq? @constant.builtin "null"))

((identifier) @keyword.operator
  (#any-of? @keyword.operator
    "and" "or" "not" "eq" "ne" "lt" "gt" "le" "ge" "div" "mod" "empty"
    "instanceof"))

; The implicit objects of the Expression Language.
((identifier) @variable.builtin
  (#any-of? @variable.builtin
    "pageContext" "pageScope" "requestScope" "sessionScope"
    "applicationScope" "param" "paramValues" "header" "headerValues"
    "cookie" "initParam"))

(member
  (identifier) @variable.member)

(call
  namespace: (identifier) @module)

(call
  name: (identifier) @function.call)

(member
  (call
    name: (identifier) @function.method.call))

(directive_name) @keyword.directive

((directive_name) @keyword.import
  (#any-of? @keyword.import "include" "taglib"))

(attribute_name) @attribute

(attribute_value) @string
