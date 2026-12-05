; The injections of the MySQL grammar. xo wrote this file (D153).
;
; The SQL of PREPARE ... FROM goes to this grammar. A string with a
; character set, such as _utf8mb4'...', has a prefix of any length, which
; #offset! cannot trim, so it stays a string.
;
; A string is one token, with its quotes, so each pattern matches one form
; of quote with #match?, and #offset! gives the text between the quotes,
; which a consumer reads with the option WithOffset of the package inject. A
; quote in the text is doubled.

((prepare_statement
  source: (string) @injection.content)
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.self))

((prepare_statement
  source: (string) @injection.content)
  (#match? @injection.content "^\"")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.self))

((prepare_statement
  source: (string) @injection.content)
  (#match? @injection.content "^[nN]'")
  (#offset! @injection.content 0 2 0 -1)
  (#set! injection.self))
