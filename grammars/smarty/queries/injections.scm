; The injections of the small Smarty grammar. xo wrote this file (D145).
;
; The text between the tags is HTML, and it goes to the grammar htmllite as
; one document. The text of a block {literal} is a part of it.

((text) @injection.content
  (#set! injection.language "htmllite")
  (#set! injection.combined))

; The text of a block {php} is PHP.
((php_block
  (raw_text) @injection.content)
  (#set! injection.language "phplite"))
