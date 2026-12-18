; The injections of the DOT grammar. xo wrote this file (D145).
;
; The text of an HTML string goes to the grammar htmllite.

((html_string
  (html) @injection.content)
  (#set! injection.language "htmllite"))
