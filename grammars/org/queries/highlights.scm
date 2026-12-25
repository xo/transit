; The highlights of the Org grammar. xo wrote this file (D145). It uses only
; the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so a pattern for
; a part of a node comes after the pattern for the node.

(headline
  (stars_1)) @markup.heading.1

(headline
  (stars_2)) @markup.heading.2

(headline
  (stars_3)) @markup.heading.3

(headline
  (stars_4)) @markup.heading.4

(headline
  (stars_5)) @markup.heading.5

(headline
  (stars_6)) @markup.heading.6

[
  (stars_1)
  (stars_2)
  (stars_3)
  (stars_4)
  (stars_5)
  (stars_6)
  (list_marker)
  (checkbox)
  (term_marker)
  (horizontal_rule)
  (table_rule)
] @punctuation.special

(table_row
  "|" @punctuation.delimiter)

(todo) @keyword

(done) @comment.hint

(priority) @constant

(cookie) @number

(tags) @label

[
  (comment)
  (comment_block)
] @comment

[
  (keyword)
  (block_delimiter)
] @keyword.directive

(value) @string

; The title of the document.
(keyword_line
  (keyword) @keyword.directive
  (#match? @keyword.directive "^#\\+([tT][iI][tT][lL][eE]|[sS][uU][bB][tT][iI][tT][lL][eE]):$")
  (value) @markup.heading)

(drawer) @keyword

(property) @property

(planning) @keyword

(language) @label

(arguments) @attribute

[
  (content)
  (fixed_width)
] @markup.raw.block

(comment_block
  (content) @comment)

(term) @property

(bold) @markup.strong

(italic) @markup.italic

(underline) @markup.underline

(strikethrough) @markup.strikethrough

[
  (verbatim)
  (code)
  (inline_call)
  (export_snippet)
] @markup.raw

[
  "[["
  "]["
  "]]"
] @punctuation.bracket

[
  (link_target)
  (url)
] @markup.link.url

[
  (link_description)
  (target)
] @markup.link.label

[
  (footnote)
  (citation)
] @markup.link

[
  (timestamp)
  (latex_environment)
  (latex_fragment)
] @string.special

(macro) @function.macro

(entity) @character.special
