; The injections of the Makefile grammar. xo wrote this file with the
; grammar (D145). The text of each line of a recipe and the argument of the
; function shell go to the grammar shell.

((shell_text) @injection.content
  (#set! injection.language "shell"))

((function_call
  function: (function_name) @_name
  (argument) @injection.content)
  (#eq? @_name "shell")
  (#set! injection.language "shell")
  (#set! injection.include-children))
