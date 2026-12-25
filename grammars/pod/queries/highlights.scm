; The highlights of the Pod grammar. xo wrote this file (D145). It uses only
; the capture names of styles/captures.txt.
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

(comment_block) @comment

[
  (h1_marker)
  (h2_marker)
  (h3_marker)
  (h4_marker)
  (h5_marker)
  (h6_marker)
  (command_name)
] @keyword.directive

(list_marker) @punctuation.special

(argument) @string

(language) @label

[
  (verbatim_block)
  (content)
] @markup.raw.block

(comment_block
  (content) @comment)

(bold) @markup.strong

(italic) @markup.italic

(code) @markup.raw

(file) @string.special.path

(index_entry) @attribute

(link_text) @markup.link.label

(link_target) @markup.link.url

(link
  "|" @punctuation.delimiter)

[
  (code_start)
  (code_end)
] @punctuation.bracket

(escape) @character.special
