; The injections of the Ninja grammar. xo wrote this file with the grammar
; (D145). The value of the variable command goes to the grammar shell. The
; injection leaves out a $ at the end of a line, so that the lines of the
; command are one line.

((command) @injection.content
  (#set! injection.language "shell"))
