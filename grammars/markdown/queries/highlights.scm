; The highlights of the Markdown grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so a pattern for
; a part of a node comes after the pattern for the node.

(atx_heading
  (atx_h1_marker)) @markup.heading.1

(atx_heading
  (atx_h2_marker)) @markup.heading.2

(atx_heading
  (atx_h3_marker)) @markup.heading.3

(atx_heading
  (atx_h4_marker)) @markup.heading.4

(atx_heading
  (atx_h5_marker)) @markup.heading.5

(atx_heading
  (atx_h6_marker)) @markup.heading.6

(setext_heading
  (heading_content) @markup.heading.1
  (setext_h1_underline))

(setext_heading
  (heading_content) @markup.heading.2
  (setext_h2_underline))

[
  (atx_h1_marker)
  (atx_h2_marker)
  (atx_h3_marker)
  (atx_h4_marker)
  (atx_h5_marker)
  (atx_h6_marker)
  (setext_h1_underline)
  (setext_h2_underline)
  (thematic_break)
  (list_marker)
  (ordered_list_marker)
  (task_list_marker)
  (table_delimiter_row)
] @punctuation.special

(block_quote
  ">" @punctuation.special)

"|" @punctuation.delimiter

(link_reference_definition
  ":" @punctuation.delimiter)

(fence_delimiter) @punctuation.delimiter

(language) @label

(code_fence_content) @markup.raw.block

(code_span) @markup.raw

(emphasis) @markup.italic

(strong_emphasis) @markup.strong

(strikethrough) @markup.strikethrough

[
  (link_text)
  (link_label)
  (image_description)
] @markup.link.label

[
  (link_destination)
  (autolink)
] @markup.link.url

(link_title) @string

(comment) @comment

(html_tag) @tag

(entity_reference) @character.special

(backslash_escape) @string.escape
