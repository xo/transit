; The highlights of the Dockerfile grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt. The injection query
; gives the shell form of a command and the body of a heredoc of RUN to the
; grammar shell, which colors them.
;
; When two patterns capture one node, the last one counts, so a pattern for
; a place comes after the pattern for the node.

(comment) @comment

(parser_directive) @keyword.directive

(keyword) @keyword

[
  (string)
  (raw_string)
  (heredoc_body)
] @string

[
  (heredoc_start)
  (heredoc_end)
] @label

(expansion) @variable

(option) @variable.parameter

(pair) @property

((word) @number
  (#match? @number "^[0-9]+(/(tcp|udp))?$"))

; The image of FROM, the AS before the name of a stage, and the name.
(instruction
  name: (keyword
    "FROM")
  (word) @string.special)

((instruction
  name: (keyword
    "FROM")
  (word) @keyword
  .
  (word) @label)
  (#match? @keyword "^(?i)as$"))

; The name of a variable of ENV in the form ENV NAME value.
(instruction
  name: (keyword
    "ENV")
  .
  (word) @variable)

[
  "["
  "]"
] @punctuation.bracket

"," @punctuation.delimiter
