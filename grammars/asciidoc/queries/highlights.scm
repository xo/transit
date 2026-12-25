; The highlights of the AsciiDoc grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so a pattern for
; a part of a node comes after the pattern for the node.

(heading
  (h1_marker)) @markup.heading.1

(heading
  (h2_marker)) @markup.heading.2

(heading
  (h3_marker)) @markup.heading.3

(heading
  (h4_marker)) @markup.heading.4

(heading
  (h5_marker)) @markup.heading.5

(heading
  (h6_marker)) @markup.heading.6

(block_title) @markup.heading

[
  (h1_marker)
  (h2_marker)
  (h3_marker)
  (h4_marker)
  (h5_marker)
  (h6_marker)
  (thematic_break)
  (page_break)
  (list_marker)
  (checkbox)
  (continuation)
] @punctuation.special

[
  (block_delimiter)
  (cell_separator)
] @punctuation.delimiter

[
  (comment)
  (comment_block)
] @comment

[
  (attribute_name)
  (term)
] @property

(term_marker) @punctuation.special

(attribute_value) @string

[
  (block_attributes)
  (source_style)
  (source_options)
] @attribute

(language) @label

(admonition) @keyword

(content) @markup.raw.block

; The content of a comment block.
(comment_block
  (content) @comment)

[
  (macro_name)
  (block_macro
    (macro_name))
] @function

; The directives of the preprocessor.
(block_macro
  (macro_name) @keyword.directive
  (#any-of? @keyword.directive "include::" "ifdef::" "ifndef::" "ifeval::" "endif::"))

[
  (target)
  (url)
  (email)
] @markup.link.url

[
  (attribute_list)
  (anchor)
] @markup.link.label

(cross_reference) @markup.link

(strong) @markup.strong

(emphasis) @markup.italic

[
  (monospace)
  (passthrough)
] @markup.raw

(mark) @string.special

(attribute_reference) @variable

(callout) @constant

(entity) @character.special

(escape) @string.escape
