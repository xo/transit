; The injections of the small HCL grammar. xo wrote this file (D145). The
; body of a heredoc with the delimiter JSON or POLICY is given to jsonlite,
; because an IAM policy is JSON. The body of a heredoc with the delimiter
; YAML is given to yaml.

(heredoc
  (heredoc_start) @_start
  (heredoc_body) @injection.content
  (#match? @_start "(JSON|POLICY)")
  (#set! injection.language "jsonlite"))

(heredoc
  (heredoc_start) @_start
  (heredoc_body) @injection.content
  (#match? @_start "YAML")
  (#set! injection.language "yaml"))
