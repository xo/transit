; The injections of the small Puppet grammar. xo wrote this file (D145). The
; body of a heredoc goes to the language that its first line names, such as
; json in @(EOT:json).
;
; A heredoc always has a body after its first line. So, with no predicate
; on the body, the query engine gives the language before it finds the
; body, and the injection is lost. The predicate makes the engine wait.

(heredoc
  (heredoc_start
    (heredoc_syntax) @injection.language)
  (heredoc_body) @injection.content
  (#not-eq? @injection.content ""))
