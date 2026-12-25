; The injections of the Textile grammar. xo wrote this file (D145).
;
; The content of a code block is in the language that its class names, such
; as ruby in bc(ruby).
(code_block
  (language) @injection.language
  (content) @injection.content)

; The content of an HTML element is in the language that its class names, such
; as ruby in <pre><code class="ruby">, as Redmine writes it.
(html_element
  (language) @injection.language
  (content) @injection.content)

; A notextile block holds HTML.
(html_block
  (content) @injection.content
  (#set! injection.language "htmllite"))

; Inline HTML is in the language htmllite.
((html_tag) @injection.content
  (#set! injection.language "htmllite"))
