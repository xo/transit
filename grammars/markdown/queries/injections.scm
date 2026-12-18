; The injections of the Markdown grammar. xo wrote this file (D145).
;
; The content of a fenced code block is in the language that the first word
; of its info string names, such as go in ```go.
(fenced_code_block
  (info_string
    (language) @injection.language)
  (code_fence_content) @injection.content)

; Inline HTML is in the language htmllite.
((html_tag) @injection.content
  (#set! injection.language "htmllite"))
