; The injections of the MDX grammar. xo wrote this file (D145).
;
; The content of a fenced code block is in the language that the first word
; of its info string names, such as go in ```go.
(fenced_code_block
  (info_string
    (language) @injection.language)
  (code_fence_content) @injection.content)

; An import, an export and an expression in braces are JavaScript with JSX.
([
  (esm)
  (expression)
] @injection.content
  (#set! injection.language "javascriptlite"))

((front_matter) @injection.content
  (#set! injection.language "yaml"))
