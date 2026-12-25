; The highlights of the small grammar of the templates of Go. xo wrote this
; file (D145). It uses only the capture names of styles/captures.txt.
;
; A node keyword holds an anonymous node with the name of the keyword, so a
; pattern such as (keyword "range") finds one keyword. When two patterns
; capture one node, the last one counts, so a pattern for a place comes after
; the pattern for the node.

(comment) @comment

[
  "{{"
  "{{-"
  "}}"
  "-}}"
] @punctuation.special

(string) @string

(raw_string) @string

(rune) @character

(escape_sequence) @string.escape

(number) @number

[
  ":="
  "="
  "|"
] @operator

"," @punctuation.delimiter

[
  "("
  ")"
] @punctuation.bracket

(variable) @variable

((variable) @variable.builtin
  (#eq? @variable.builtin "$"))

(dot) @variable.builtin

(field
  "." @punctuation.delimiter)

(field
  (identifier) @variable.member)

; A name with no dot and no $ is a function, such as a function of Helm.
(action
  (identifier) @function.call)

(list
  (identifier) @function.call)

((identifier) @function.builtin
  (#any-of? @function.builtin
    "and" "call" "eq" "ge" "gt" "html" "index" "js" "le" "len" "lt" "ne"
    "not" "or" "print" "printf" "println" "slice" "urlquery"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#eq? @constant.builtin "nil"))

(keyword) @keyword

(keyword
  [
    "if"
    "else"
    "with"
  ]) @keyword.conditional

(keyword
  [
    "range"
    "break"
    "continue"
  ]) @keyword.repeat

(keyword
  "template") @keyword.import

; The name of a template, as in {{ define "page" }}.
(action
  (keyword
    [
      "define"
      "block"
      "template"
    ])
  .
  (string) @label)
