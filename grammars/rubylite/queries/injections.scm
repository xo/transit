; The injections of the small Ruby grammar. xo wrote this file (D145).
;
; The body of a heredoc goes to the language that its delimiter names, as
; in <<~SQL.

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
  (#match? @_end "^XML$")
  (#set! injection.language "xml"))

((heredoc
  (heredoc_body) @injection.content
  (heredoc_end) @_end)
  (#match? @_end "^JSON$")
  (#set! injection.language "jsonlite"))

((heredoc
  (heredoc_body) @injection.content
  (heredoc_end) @_end)
  (#match? @_end "^YAML$")
  (#set! injection.language "yaml"))

((heredoc
  (heredoc_body) @injection.content
  (heredoc_end) @_end)
  (#match? @_end "^SH$")
  (#set! injection.language "shell"))
