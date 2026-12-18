; The injections of the small Svelte grammar. xo wrote this file (D145).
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

; An expression and the raw text of the tag of a block and of a special
; tag hold JavaScript.
([
  (expression
    (raw_text) @injection.content)
  (block_start
    (raw_text) @injection.content)
  (block_branch
    (raw_text) @injection.content)
  (special_tag
    (raw_text) @injection.content)
]
  (#set! injection.language "javascriptlite"))
