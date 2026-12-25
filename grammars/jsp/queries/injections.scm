; The injections of the small grammar of Java Server Pages. xo wrote this file
; (D145).
;
; The text between the tags is HTML, and it goes to the grammar htmllite as
; one document.

((text) @injection.content
  (#set! injection.language "htmllite")
  (#set! injection.combined))

; The code of the tags is Java. It is one document, because a block can start
; in one tag and end in another tag.
((java_code) @injection.content
  (#set! injection.language "javalite")
  (#set! injection.combined))
