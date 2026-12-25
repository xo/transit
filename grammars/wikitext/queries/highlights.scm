; The highlights of the Wikitext grammar. xo wrote this file (D145). It uses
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

[
  (h1_marker)
  (h2_marker)
  (h3_marker)
  (h4_marker)
  (h5_marker)
  (h6_marker)
  (heading_end)
  (horizontal_rule)
  (list_marker)
] @punctuation.special

(comment) @comment

(redirect) @keyword.directive

(bold) @markup.strong

(italic) @markup.italic

(bold_italic) @markup.strong

[
  (link)
  (external_link)
] @markup.link.label

[
  (link_target)
  (url)
] @markup.link.url

(link
  [
    "[["
    "]"
  ] @punctuation.bracket)

(external_link
  [
    "["
    "]"
  ] @punctuation.bracket)

[
  "{{"
  "}}"
  "{{{"
  "}}}"
] @punctuation.bracket

[
  "|"
  "||"
  "!!"
  (table_mark)
] @punctuation.delimiter

(template_name) @function

(function_name) @function.macro

(parameter) @variable.parameter

(parameter_name) @property

[
  "<"
  ">"
  "/>"
  (tag_name)
  (closing_tag)
] @tag

(attribute_name) @attribute

[
  (attribute_value)
  (language)
] @string

(content) @markup.raw.block

(behavior_switch) @keyword.directive

[
  (signature)
  (entity)
] @character.special
