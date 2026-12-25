; The highlights of the Textile grammar. xo wrote this file (D145). It uses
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

(comment) @comment

[
  (h1_marker)
  (h2_marker)
  (h3_marker)
  (h4_marker)
  (h5_marker)
  (h6_marker)
  (block_marker)
] @keyword.directive

[
  (list_marker)
  (definition_mark)
] @punctuation.special

(cell_marker) @punctuation.delimiter

(language) @label

(content) @markup.raw.block

(strong) @markup.strong

(emphasis) @markup.italic

(citation) @markup.link

(deleted) @markup.strikethrough

(inserted) @markup.underline

[
  (script)
  (span)
] @string.special

[
  (code)
  (escaped)
] @markup.raw

(link_text) @markup.link.label

(url) @markup.link.url

(wiki_link) @markup.link

(macro) @function.macro

(image_source) @string.special.path

(footnote_reference) @markup.link

(acronym) @constant

(symbol) @character.special

[
  (html_tag)
  (element_tag)
] @tag
