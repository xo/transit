; The injections of the small FreeMarker grammar. xo wrote this file (D145).
;
; The text between the tags is HTML, and it goes to the grammar htmllite as
; one document. The text of a block <#noparse> is a part of it.

((text) @injection.content
  (#set! injection.language "htmllite")
  (#set! injection.combined))
