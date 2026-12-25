; The injections of the small grammar of the EEx and HEEx templates of Phoenix.
; xo wrote this file (D145).
;
; The code in the tags of EEx is Elixir. It is one document, because a block
; can start in one tag and end in another tag.
((eex_code) @injection.content
  (#set! injection.language "elixir")
  (#set! injection.combined))

; An expression holds Elixir too. The braces and the strings in it are
; children of the node, so the injection includes the children.
((expression_code) @injection.content
  (#set! injection.language "elixir")
  (#set! injection.include-children))

; The raw text of <script> goes to the grammar javascriptlite, and the raw
; text of <style> goes to the grammar css. A tag of EEx can split the text of
; an element, so the text of all the elements is one document.
((script_element
  (raw_text) @injection.content)
  (#set! injection.language "javascriptlite")
  (#set! injection.combined))

((style_element
  (raw_text) @injection.content)
  (#set! injection.language "css")
  (#set! injection.combined))

; The value of the attribute style holds the declarations of CSS.
(attribute
  (attribute_name) @_name
  (#match? @_name "^[sS][tT][yY][lL][eE]$")
  (quoted_attribute_value
    .
    (attribute_value) @injection.content
    .)
  (#set! injection.language "css"))

; The value of an attribute of an event, such as onclick, holds JavaScript.
(attribute
  (attribute_name) @_name
  (#match? @_name "^[oO][nN]")
  (quoted_attribute_value
    .
    (attribute_value) @injection.content
    .)
  (#set! injection.language "javascriptlite"))
