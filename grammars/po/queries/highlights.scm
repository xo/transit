; The highlights of the PO grammar. xo wrote this file (D145). It uses only
; the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so a pattern for
; a part of a node comes after the pattern for the node.

[
  (comment)
  (reference_comment)
  (flag_comment)
  (previous_comment)
  (obsolete_comment)
] @comment

(extracted_comment) @comment.documentation

(reference) @string.special.path

(flag) @attribute

; A translation that a person must look at again.
((flag) @comment.warning
  (#eq? @comment.warning "fuzzy"))

(flag_comment
  "," @punctuation.delimiter)

(keyword) @keyword

(plural_index
  [
    "["
    "]"
  ] @punctuation.bracket)

(number) @number

(string) @string

(header_field) @property

(escape_sequence) @string.escape

(placeholder) @string.special
