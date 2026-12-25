; The highlights of the BibTeX grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt. When two patterns capture
; one node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

; BibTeX reads each text between two entries as a comment.
[
  (comment)
  (comment_entry)
  (text)
] @comment

(entry_type) @keyword

(key) @markup.link.label

(field_name) @property

(abbreviation) @constant

(number) @number

[
  (braced_text)
  (quoted_text)
] @string

(command) @string.escape

(math) @string.special

; The name that @string defines.
(string_definition
  (field
    name: (field_name) @constant))

; The text of a field that holds an address.
(field
  name: (field_name) @property
  (#match? @property "^([uU][rR][lL]|[dD][oO][iI]|[eE]print)$")
  [
    (braced_text
      (text_content) @string.special.url)
    (quoted_text
      (text_content) @string.special.url)
  ])

[
  "="
  "#"
] @operator

"," @punctuation.delimiter

[
  "("
  ")"
] @punctuation.bracket

(entry
  [
    "{"
    "}"
  ] @punctuation.bracket)

(string_definition
  [
    "{"
    "}"
  ] @punctuation.bracket)

(preamble
  [
    "{"
    "}"
  ] @punctuation.bracket)
