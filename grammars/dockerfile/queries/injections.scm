; The injections of the Dockerfile grammar. xo wrote this file with the
; grammar (D145). The shell form of RUN, CMD and ENTRYPOINT and the body of
; a heredoc of RUN go to the grammar shell.

((shell_command) @injection.content
  (#set! injection.language "shell"))

((heredoc_body) @injection.content
  (#set! injection.language "shell"))
