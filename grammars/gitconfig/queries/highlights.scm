; The highlights of the gitconfig grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt. When two patterns
; capture one node, the last one counts, so a pattern for a place comes
; after the pattern for the node.

(comment) @comment

(section_name) @type

(subsection_name) @string.special

(name) @property

(value) @string

(escape_sequence) @string.escape

(boolean) @boolean

(integer) @number

"=" @operator

[
  "["
  "]"
] @punctuation.bracket
