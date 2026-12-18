; The injections of the PL/pgSQL grammar. xo wrote this file with the
; grammar (D122). Each expression and each SQL statement in a body goes to
; the grammar postgres. The grammar postgres reads an expression alone as
; well as a statement, so the layer of an expression has no ERROR node.

((sql_expression) @injection.content
  (#set! injection.language "postgres"))

((sql_statement) @injection.content
  (#set! injection.language "postgres"))
