; The highlights of the Mermaid grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; diagram from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "class")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(directive) @keyword.directive

(identifier) @variable

(keyword) @keyword

; The directions of a flowchart.
(keyword
  [
    "TB"
    "TD"
    "BT"
    "RL"
    "LR"
  ]) @constant.builtin

[
  (shape)
  (edge_label)
  (message)
  (string)
] @string

(number) @number

(date) @string.special

(color) @constant

(start_end) @constant.builtin

(arrow) @operator

[
  ":"
  ":::"
  ","
  ";"
] @punctuation.delimiter

[
  "{"
  "}"
] @punctuation.bracket

; The name of a class, after class, classDef or :::.
(diagram
  (keyword
    [
      "class"
      "classDef"
    ])
  .
  (identifier) @type)

(diagram
  ":::"
  .
  (identifier) @type)

(block
  ":::"
  .
  (identifier) @type)
