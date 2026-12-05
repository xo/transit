; The injections of the SQL Server grammar. xo wrote this file (D153).
;
; The SQL of EXEC('...') and the SQL in the first argument of sp_executesql
; go to this grammar. The @script of sp_execute_external_script goes to the
; grammar python when its @language is N'Python'. R has no grammar.
;
; A string is one token, with its quotes, so each pattern matches one form
; of quote with #match?, and #offset! gives the text between the quotes,
; which a consumer reads with the option WithOffset of the package inject. A
; quote in the text is doubled.

((execute_statement
  (string) @injection.content)
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.self))

((execute_statement
  (string) @injection.content)
  (#match? @injection.content "^[nN]'")
  (#offset! @injection.content 0 2 0 -1)
  (#set! injection.self))

((execute_statement
  procedure: (object_reference
    name: (identifier) @_procedure)
  .
  (execute_argument
    value: (string) @injection.content))
  (#match? @_procedure "^(?i)sp_executesql$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.self))

((execute_statement
  procedure: (object_reference
    name: (identifier) @_procedure)
  .
  (execute_argument
    value: (string) @injection.content))
  (#match? @_procedure "^(?i)sp_executesql$")
  (#match? @injection.content "^[nN]'")
  (#offset! @injection.content 0 2 0 -1)
  (#set! injection.self))

((execute_statement
  procedure: (object_reference
    name: (identifier) @_procedure)
  (execute_argument
    name: (variable) @_language_name
    value: (string) @_language)
  (execute_argument
    name: (variable) @_script_name
    value: (string) @injection.content))
  (#match? @_procedure "^(?i)sp_execute_external_script$")
  (#match? @_language_name "^(?i)@language$")
  (#match? @_language "^(?i)[nN]?'python'$")
  (#match? @_script_name "^(?i)@script$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "python"))

((execute_statement
  procedure: (object_reference
    name: (identifier) @_procedure)
  (execute_argument
    name: (variable) @_language_name
    value: (string) @_language)
  (execute_argument
    name: (variable) @_script_name
    value: (string) @injection.content))
  (#match? @_procedure "^(?i)sp_execute_external_script$")
  (#match? @_language_name "^(?i)@language$")
  (#match? @_language "^(?i)[nN]?'python'$")
  (#match? @_script_name "^(?i)@script$")
  (#match? @injection.content "^[nN]'")
  (#offset! @injection.content 0 2 0 -1)
  (#set! injection.language "python"))

((execute_statement
  procedure: (object_reference
    name: (identifier) @_procedure)
  (execute_argument
    name: (variable) @_script_name
    value: (string) @injection.content)
  (execute_argument
    name: (variable) @_language_name
    value: (string) @_language))
  (#match? @_procedure "^(?i)sp_execute_external_script$")
  (#match? @_language_name "^(?i)@language$")
  (#match? @_language "^(?i)[nN]?'python'$")
  (#match? @_script_name "^(?i)@script$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "python"))

((execute_statement
  procedure: (object_reference
    name: (identifier) @_procedure)
  (execute_argument
    name: (variable) @_script_name
    value: (string) @injection.content)
  (execute_argument
    name: (variable) @_language_name
    value: (string) @_language))
  (#match? @_procedure "^(?i)sp_execute_external_script$")
  (#match? @_language_name "^(?i)@language$")
  (#match? @_language "^(?i)[nN]?'python'$")
  (#match? @_script_name "^(?i)@script$")
  (#match? @injection.content "^[nN]'")
  (#offset! @injection.content 0 2 0 -1)
  (#set! injection.language "python"))
