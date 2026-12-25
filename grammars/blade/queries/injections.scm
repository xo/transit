; The injections of the small Blade grammar. xo wrote this file (D145).
;
; The text between the directives is HTML, and it goes to the grammar
; htmllite as one document.

((text) @injection.content
  (#set! injection.language "htmllite")
  (#set! injection.combined))

; The content of an echo, the arguments of a directive and the text of @php
; are PHP. The parentheses in the arguments are children of the node, so the
; injection includes the children.
((php_code) @injection.content
  (#set! injection.language "phplite")
  (#set! injection.include-children))

((php_tag) @injection.content
  (#set! injection.language "phplite"))
