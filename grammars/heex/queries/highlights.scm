; The highlights of the small grammar of the EEx and HEEx templates of
; Phoenix. xo wrote this file (D145). It uses only the capture names of
; styles/captures.txt.

(comment) @comment

(html_comment) @comment

(eex_tag
  [
    "<%"
    "<%="
    "<%|"
    "<%/"
    "%>"
  ] @punctuation.special)

(doctype) @constant

(doctype
  "DOCTYPE" @keyword)

(tag_name) @tag

; A component is a function of Elixir.
(component_name) @function

(slot_name) @label

(attribute_name) @attribute

(special_name) @keyword

(attribute_value) @string

(quoted_attribute_value) @string

(entity) @character.special

(expression
  [
    "{"
    "}"
  ] @punctuation.special)

"=" @operator

[
  "<"
  ">"
  "</"
  "/>"
  "<!"
] @punctuation.bracket
