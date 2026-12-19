; The highlights of the small Liquid grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items in a tag, so the patterns find the parts
; of a tag from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "for")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(raw_block) @string.special

[
  "{{"
  "{{-"
  "}}"
  "-}}"
  "{%"
  "{%-"
  "%}"
  "-%}"
] @punctuation.special

(string) @string

(number) @number

(operator) @operator

[
  ","
  ":"
  "."
  "|"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
] @punctuation.bracket

(identifier) @variable

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "nil" "null" "empty" "blank"))

((identifier) @variable.builtin
  (#any-of? @variable.builtin "forloop" "tablerowloop"))

(keyword) @keyword

(keyword
  [
    "if"
    "elsif"
    "else"
    "endif"
    "unless"
    "endunless"
    "case"
    "when"
    "endcase"
  ]) @keyword.conditional

(keyword
  [
    "for"
    "endfor"
    "break"
    "continue"
    "tablerow"
    "endtablerow"
  ]) @keyword.repeat

(keyword
  [
    "and"
    "or"
    "contains"
    "in"
  ]) @keyword.operator

(keyword
  [
    "include"
    "render"
    "layout"
  ]) @keyword.import

; The first name of a tag that is not a keyword is a tag, such as section
; or form of Shopify.
(tag
  .
  (identifier) @keyword)

(attribute
  (identifier) @variable.member)

(filter
  (identifier) @function)

; A named argument, as in {% render "card", title: x %}.
(tag
  (identifier) @variable.parameter
  .
  ":")

(object
  (identifier) @variable.parameter
  .
  ":")

; The name of a variable that assign, capture, increment or decrement sets.
(tag
  (keyword
    [
      "assign"
      "capture"
      "increment"
      "decrement"
    ])
  .
  (identifier) @variable)
