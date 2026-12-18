; The injections of the small Vue grammar. xo wrote this file (D145).
;
; The raw text of <script> goes to the grammar javascriptlite, or to the
; grammar typescriptlite when its attribute lang names TypeScript. The raw
; text of <style> goes to the grammar css, scss or less, by its attribute
; lang. The field language holds the attribute lang.

((script_element
  (start_tag
    !language)
  (raw_text) @injection.content)
  (#set! injection.language "javascriptlite"))

((script_element
  (start_tag
    language: (attribute
      [
        (attribute_value) @_lang
        (quoted_attribute_value
          (attribute_value) @_lang)
      ]))
  (raw_text) @injection.content)
  (#match? @_lang "^(js|jsx|javascript)$")
  (#set! injection.language "javascriptlite"))

((script_element
  (start_tag
    language: (attribute
      [
        (attribute_value) @_lang
        (quoted_attribute_value
          (attribute_value) @_lang)
      ]))
  (raw_text) @injection.content)
  (#match? @_lang "^(ts|tsx|typescript)$")
  (#set! injection.language "typescriptlite"))

((style_element
  (start_tag
    !language)
  (raw_text) @injection.content)
  (#set! injection.language "css"))

((style_element
  (start_tag
    language: (attribute
      [
        (attribute_value) @_lang
        (quoted_attribute_value
          (attribute_value) @_lang)
      ]))
  (raw_text) @injection.content)
  (#eq? @_lang "css")
  (#set! injection.language "css"))

((style_element
  (start_tag
    language: (attribute
      [
        (attribute_value) @_lang
        (quoted_attribute_value
          (attribute_value) @_lang)
      ]))
  (raw_text) @injection.content)
  (#eq? @_lang "scss")
  (#set! injection.language "scss"))

((style_element
  (start_tag
    language: (attribute
      [
        (attribute_value) @_lang
        (quoted_attribute_value
          (attribute_value) @_lang)
      ]))
  (raw_text) @injection.content)
  (#eq? @_lang "less")
  (#set! injection.language "less"))

; The value of a directive and the text of an interpolation hold
; JavaScript.
(directive_attribute
  (quoted_attribute_value
    (attribute_value) @injection.content)
  (#set! injection.language "javascriptlite"))

((interpolation
  (raw_text) @injection.content)
  (#set! injection.language "javascriptlite"))

; The value of the attribute style holds the declarations of CSS.
(attribute
  (attribute_name) @_name
  (#match? @_name "^[sS][tT][yY][lL][eE]$")
  (quoted_attribute_value
    (attribute_value) @injection.content)
  (#set! injection.language "css"))
