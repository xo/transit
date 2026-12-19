; The highlights of the small reStructuredText grammar. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so a pattern for
; a part of a node comes after the pattern for the node.

(section
  (title) @markup.heading)

[
  (underline)
  (transition)
  (table_border)
  (list_marker)
  (enumerator)
] @punctuation.special

(line_block
  "|" @punctuation.special)

(field_name) @property

(comment) @comment

[
  (directive_name)
  (substitution_definition
    (directive_name))
] @function

"::" @punctuation.special

(arguments) @string

(language) @label

(option) @attribute

(content) @markup.raw.block

[
  (target_name)
  (footnote_label)
  (substitution_name)
  (inline_target)
] @markup.link.label

[
  (reference)
  (footnote_reference)
  (substitution_reference)
] @markup.link

(url) @markup.link.url

(strong) @markup.strong

(emphasis) @markup.italic

(literal) @markup.raw

(interpreted_text) @string.special

(role) @function.builtin

(escape) @string.escape
