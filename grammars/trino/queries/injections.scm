; The injections of the Trino grammar. xo wrote this file (D153).
;
; The body of a function in Python goes to the grammar python, as Trino
; writes it: LANGUAGE PYTHON, then AS and the body in $$. The body is one
; token with its dollar quotes, so #offset! gives the text between them,
; which a consumer reads with the option WithOffset of the package inject.

((function_definition
  language: (identifier) @_language
  body: (dollar_string) @injection.content)
  (#match? @_language "^(?i)python$")
  (#offset! @injection.content 0 2 0 -2)
  (#set! injection.language "python"))
