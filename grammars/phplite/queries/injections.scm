; The injections of the small PHP grammar. xo wrote this file (D145).
;
; The text outside the blocks of PHP is HTML, and it goes to the grammar
; htmllite as one document.

((text) @injection.content
  (#set! injection.language "htmllite")
  (#set! injection.combined))

; The body of a heredoc goes to the language that its delimiter names, as
; in <<<SQL.
((heredoc
  (heredoc_body) @injection.content
  (heredoc_end) @_end)
  (#match? @_end "^SQL$")
  (#set! injection.language "sql"))

((heredoc
  (heredoc_body) @injection.content
  (heredoc_end) @_end)
  (#match? @_end "^HTML$")
  (#set! injection.language "htmllite"))

((heredoc
  (heredoc_body) @injection.content
  (heredoc_end) @_end)
  (#match? @_end "^JSON$")
  (#set! injection.language "jsonlite"))

((heredoc
  (heredoc_body) @injection.content
  (heredoc_end) @_end)
  (#match? @_end "^XML$")
  (#set! injection.language "xml"))

((heredoc
  (heredoc_body) @injection.content
  (heredoc_end) @_end)
  (#match? @_end "^CSS$")
  (#set! injection.language "css"))

((heredoc
  (heredoc_body) @injection.content
  (heredoc_end) @_end)
  (#match? @_end "^JS$")
  (#set! injection.language "javascriptlite"))
