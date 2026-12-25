; The injections of the small grammar of the templates of Go. xo wrote this
; file (D145).
;
; The text between the actions goes to the grammar htmllite as one document.
; Text that is not HTML, such as Markdown, reads there as text with no color.
; For the text of a chart of Helm, use the query injections-yaml.scm.

((text) @injection.content
  (#set! injection.language "htmllite")
  (#set! injection.combined))
