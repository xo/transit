; The injections of the small Astro grammar. xo wrote this file (D145).
;
; The frontmatter and the raw text of <script> hold TypeScript. JavaScript
; is TypeScript too, so <script is:inline> needs no pattern of its own.

((frontmatter
  (raw_text) @injection.content)
  (#set! injection.language "typescriptlite"))

((script_element
  (raw_text) @injection.content)
  (#set! injection.language "typescriptlite"))

; An expression holds TypeScript, with JSX in it. The braces in it are
; children of the node, so the injection includes the children.
((expression
  (raw_text) @injection.content)
  (#set! injection.language "typescriptlite")
  (#set! injection.include-children))

((template_string) @injection.content
  (#set! injection.language "typescriptlite"))

; The raw text of <style> goes to the grammar css, scss, sass or less, by
; its attribute lang. The field language holds the attribute lang.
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
  (#eq? @_lang "sass")
  (#set! injection.language "sass"))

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

; The value of the attribute style holds the declarations of CSS.
(attribute
  (attribute_name) @_name
  (#match? @_name "^[sS][tT][yY][lL][eE]$")
  (quoted_attribute_value
    (attribute_value) @injection.content)
  (#set! injection.language "css"))
