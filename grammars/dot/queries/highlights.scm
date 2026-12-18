; The highlights of the DOT grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as
; (keyword "subgraph") finds one keyword. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(html_string) @string.special

(number) @number

(identifier) @variable

(keyword) @keyword

[
  (edgeop)
  "="
  "+"
] @operator

[
  ";"
  ","
  ":"
] @punctuation.delimiter

[
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(html_string
  [
    "<"
    ">"
  ] @punctuation.bracket)

; The name and the value of an attribute.
(attribute
  name: (_) @property)

(attribute
  value: (identifier) @constant)

; A port of a node, and its compass point.
(port
  (_) @variable.member)

; The name of a graph or of a subgraph.
(source_file
  (keyword
    [
      "graph"
      "digraph"
    ])
  .
  [
    (identifier)
    (string)
  ] @type)

(source_file
  (keyword
    "subgraph")
  .
  [
    (identifier)
    (string)
  ] @type)

(block
  (keyword
    "subgraph")
  .
  [
    (identifier)
    (string)
  ] @type)
