; The injections of the Org grammar. xo wrote this file (D145).
;
; The content of a source block is in the language that its first line names,
; such as python in #+begin_src python.
(src_block
  (language) @injection.language
  (content) @injection.content)

; The content of an export block is in the language of its backend, such as
; html in #+begin_export html.
(export_block
  (language) @injection.language
  (content) @injection.content)

; An environment and a fragment of LaTeX are in the language tex.
((latex_environment) @injection.content
  (#set! injection.language "tex"))

((latex_fragment) @injection.content
  (#set! injection.language "tex"))
