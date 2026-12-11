; The injections of the Oracle grammar. xo wrote this file (D153, D155).
;
; The SQL or the PL/SQL of EXECUTE IMMEDIATE goes to this grammar.
;
; A string is one token, with its quotes, so each pattern matches one form
; of quote with #match?, and #offset! gives the text between the quotes,
; which a consumer reads with the option WithOffset of the package inject. A
; quote in the text is doubled.

(_
  (keyword
    "EXECUTE")
  .
  (keyword
    "IMMEDIATE")
  .
  (string) @injection.content
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.self))

(_
  (keyword
    "EXECUTE")
  .
  (keyword
    "IMMEDIATE")
  .
  (string) @injection.content
  (#match? @injection.content "^[nN]'")
  (#offset! @injection.content 0 2 0 -1)
  (#set! injection.self))

(_
  (keyword
    "EXECUTE")
  .
  (keyword
    "IMMEDIATE")
  .
  (string) @injection.content
  (#match? @injection.content "^[qQ]'")
  (#offset! @injection.content 0 3 0 -2)
  (#set! injection.self))

(_
  (keyword
    "EXECUTE")
  .
  (keyword
    "IMMEDIATE")
  .
  (string) @injection.content
  (#match? @injection.content "^[nN][qQ]'")
  (#offset! @injection.content 0 4 0 -2)
  (#set! injection.self))
