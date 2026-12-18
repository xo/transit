; The injections of the small HTML grammar. xo wrote this file (D145).
;
; The raw text of <script> goes to the grammar javascriptlite, and the raw
; text of <style> goes to the grammar css.

((script_element
  (raw_text) @injection.content)
  (#set! injection.language "javascriptlite"))

((style_element
  (raw_text) @injection.content)
  (#set! injection.language "css"))

; The value of the attribute style holds the declarations of CSS.
(attribute
  (attribute_name) @_name
  (#match? @_name "^[sS][tT][yY][lL][eE]$")
  (quoted_attribute_value
    (attribute_value) @injection.content)
  (#set! injection.language "css"))

; The value of an attribute of an event, such as onclick, holds JavaScript.
(attribute
  (attribute_name) @_name
  (#match? @_name "^[oO][nN]")
  (quoted_attribute_value
    (attribute_value) @injection.content)
  (#set! injection.language "javascriptlite"))
