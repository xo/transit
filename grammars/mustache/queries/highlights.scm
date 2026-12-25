; The highlights of the small Mustache grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt. When two patterns
; capture one node, the last one counts, so a pattern for a place comes
; after the pattern for the node.

(comment) @comment

[
  "{{"
  "}}"
  "{{{"
  "}}}"
  "#"
  "^"
  "/"
  ">"
  "<"
  "$"
  "&"
  "*"
  "="
] @punctuation.special

(delimiter) @string.special

(string) @string

[
  "|"
  "."
] @punctuation.delimiter

(identifier) @variable

; The names after the first dot of a path.
(path
  (identifier)
  (identifier) @variable.member)

; The tag {{.}} names the context.
(context) @variable.builtin

; The name of a section, as in {{#items}} or {{/items}}.
(section_start
  (path
    .
    (identifier) @function))

(section_end
  (path
    .
    (identifier) @function))

; The name of a template, as in {{>header}} or {{<layout}}.
(partial
  (path
    (identifier) @module))

(parent
  (path
    (identifier) @module))

; The name of a block that a parent can replace, as in {{$title}}.
(block
  (path
    (identifier) @label))
