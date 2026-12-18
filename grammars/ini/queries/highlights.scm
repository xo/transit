; The highlights of the INI grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt. When two patterns capture
; one node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(section_name) @type

(key) @property

(value) @string

((value) @number
  (#match? @number "^[+-]?[0-9]+(\\.[0-9]+)?$"))

((value) @boolean
  (#match? @boolean "^([Tt]rue|[Ff]alse|TRUE|FALSE|[Yy]es|[Nn]o|YES|NO|[Oo]n|[Oo]ff|ON|OFF)$"))

[
  "="
  ":"
] @operator

[
  "["
  "]"
] @punctuation.bracket
