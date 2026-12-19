; The injections of the small Handlebars grammar. xo wrote this file (D145).
;
; The text between the tags is HTML, and it goes to the grammar htmllite as
; one document.

((text) @injection.content
  (#set! injection.language "htmllite")
  (#set! injection.combined))
