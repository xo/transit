; The injections of the shell session grammar. xo wrote this file with the
; grammar (D145). The commands go to the grammar shell as one text, so that
; a command can go on in the next command, as the lines of a heredoc after
; > do. The output is not part of the text.

((command) @injection.content
  (#set! injection.language "shell")
  (#set! injection.combined))
