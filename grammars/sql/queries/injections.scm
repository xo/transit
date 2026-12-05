; The injections of the generic SQL grammar. xo wrote this file (D153).
;
; The body of a function in another language goes to its grammar, as
; Snowflake, BigQuery and Databricks write it: LANGUAGE PYTHON, JAVASCRIPT
; or JS, JAVA and SQL, then AS and the body in a string. The SQL of EXECUTE
; IMMEDIATE goes to this grammar.
;
; A string is one token, with its delimiters, such as $$, ''' or r""". So
; each pattern matches one form of delimiter with #match?, and #offset! gives
; the text between them, which a consumer reads with the option WithOffset
; of the package inject. A quote in a string in single quotes is doubled.

; LANGUAGE python

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)python$")
  (#match? @injection.content "^'''")
  (#offset! @injection.content 0 3 0 -3)
  (#set! injection.language "python"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)python$")
  (#match? @injection.content "^\"\"\"")
  (#offset! @injection.content 0 3 0 -3)
  (#set! injection.language "python"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)python$")
  (#match? @injection.content "^'([^']|'[^'])")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "python"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)python$")
  (#match? @injection.content "^[rRbB]'''")
  (#offset! @injection.content 0 4 0 -3)
  (#set! injection.language "python"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)python$")
  (#match? @injection.content "^[rRbB]\"\"\"")
  (#offset! @injection.content 0 4 0 -3)
  (#set! injection.language "python"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)python$")
  (#match? @injection.content "^[rRbB]'([^']|'[^'])")
  (#offset! @injection.content 0 2 0 -1)
  (#set! injection.language "python"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)python$")
  (#match? @injection.content "^[rRbB][rRbB]'''")
  (#offset! @injection.content 0 5 0 -3)
  (#set! injection.language "python"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)python$")
  (#match? @injection.content "^[rRbB][rRbB]\"\"\"")
  (#offset! @injection.content 0 5 0 -3)
  (#set! injection.language "python"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)python$")
  (#match? @injection.content "^[rRbB][rRbB]'([^']|'[^'])")
  (#offset! @injection.content 0 3 0 -1)
  (#set! injection.language "python"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)python$")
  (#match? @injection.content "^\\$\\$")
  (#offset! @injection.content 0 2 0 -2)
  (#set! injection.language "python"))

; LANGUAGE javascript

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)(javascript|js)$")
  (#match? @injection.content "^'''")
  (#offset! @injection.content 0 3 0 -3)
  (#set! injection.language "javascript"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)(javascript|js)$")
  (#match? @injection.content "^\"\"\"")
  (#offset! @injection.content 0 3 0 -3)
  (#set! injection.language "javascript"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)(javascript|js)$")
  (#match? @injection.content "^'([^']|'[^'])")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "javascript"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)(javascript|js)$")
  (#match? @injection.content "^[rRbB]'''")
  (#offset! @injection.content 0 4 0 -3)
  (#set! injection.language "javascript"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)(javascript|js)$")
  (#match? @injection.content "^[rRbB]\"\"\"")
  (#offset! @injection.content 0 4 0 -3)
  (#set! injection.language "javascript"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)(javascript|js)$")
  (#match? @injection.content "^[rRbB]'([^']|'[^'])")
  (#offset! @injection.content 0 2 0 -1)
  (#set! injection.language "javascript"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)(javascript|js)$")
  (#match? @injection.content "^[rRbB][rRbB]'''")
  (#offset! @injection.content 0 5 0 -3)
  (#set! injection.language "javascript"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)(javascript|js)$")
  (#match? @injection.content "^[rRbB][rRbB]\"\"\"")
  (#offset! @injection.content 0 5 0 -3)
  (#set! injection.language "javascript"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)(javascript|js)$")
  (#match? @injection.content "^[rRbB][rRbB]'([^']|'[^'])")
  (#offset! @injection.content 0 3 0 -1)
  (#set! injection.language "javascript"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)(javascript|js)$")
  (#match? @injection.content "^\\$\\$")
  (#offset! @injection.content 0 2 0 -2)
  (#set! injection.language "javascript"))

; LANGUAGE java

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)java$")
  (#match? @injection.content "^'''")
  (#offset! @injection.content 0 3 0 -3)
  (#set! injection.language "java"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)java$")
  (#match? @injection.content "^\"\"\"")
  (#offset! @injection.content 0 3 0 -3)
  (#set! injection.language "java"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)java$")
  (#match? @injection.content "^'([^']|'[^'])")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "java"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)java$")
  (#match? @injection.content "^[rRbB]'''")
  (#offset! @injection.content 0 4 0 -3)
  (#set! injection.language "java"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)java$")
  (#match? @injection.content "^[rRbB]\"\"\"")
  (#offset! @injection.content 0 4 0 -3)
  (#set! injection.language "java"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)java$")
  (#match? @injection.content "^[rRbB]'([^']|'[^'])")
  (#offset! @injection.content 0 2 0 -1)
  (#set! injection.language "java"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)java$")
  (#match? @injection.content "^[rRbB][rRbB]'''")
  (#offset! @injection.content 0 5 0 -3)
  (#set! injection.language "java"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)java$")
  (#match? @injection.content "^[rRbB][rRbB]\"\"\"")
  (#offset! @injection.content 0 5 0 -3)
  (#set! injection.language "java"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)java$")
  (#match? @injection.content "^[rRbB][rRbB]'([^']|'[^'])")
  (#offset! @injection.content 0 3 0 -1)
  (#set! injection.language "java"))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)java$")
  (#match? @injection.content "^\\$\\$")
  (#offset! @injection.content 0 2 0 -2)
  (#set! injection.language "java"))

; LANGUAGE SQL

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)sql$")
  (#match? @injection.content "^'''")
  (#offset! @injection.content 0 3 0 -3)
  (#set! injection.self))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)sql$")
  (#match? @injection.content "^\"\"\"")
  (#offset! @injection.content 0 3 0 -3)
  (#set! injection.self))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)sql$")
  (#match? @injection.content "^'([^']|'[^'])")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.self))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)sql$")
  (#match? @injection.content "^[rRbB]'''")
  (#offset! @injection.content 0 4 0 -3)
  (#set! injection.self))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)sql$")
  (#match? @injection.content "^[rRbB]\"\"\"")
  (#offset! @injection.content 0 4 0 -3)
  (#set! injection.self))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)sql$")
  (#match? @injection.content "^[rRbB]'([^']|'[^'])")
  (#offset! @injection.content 0 2 0 -1)
  (#set! injection.self))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)sql$")
  (#match? @injection.content "^[rRbB][rRbB]'''")
  (#offset! @injection.content 0 5 0 -3)
  (#set! injection.self))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)sql$")
  (#match? @injection.content "^[rRbB][rRbB]\"\"\"")
  (#offset! @injection.content 0 5 0 -3)
  (#set! injection.self))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)sql$")
  (#match? @injection.content "^[rRbB][rRbB]'([^']|'[^'])")
  (#offset! @injection.content 0 3 0 -1)
  (#set! injection.self))

((create_function_statement
  (keyword) @_keyword
  .
  (keyword) @_language
  body: (string) @injection.content)
  (#match? @_keyword "^(?i)language$")
  (#match? @_language "^(?i)sql$")
  (#match? @injection.content "^\\$\\$")
  (#offset! @injection.content 0 2 0 -2)
  (#set! injection.self))

; EXECUTE IMMEDIATE

((execute_statement
  statement: (string) @injection.content)
  (#match? @injection.content "^'''")
  (#offset! @injection.content 0 3 0 -3)
  (#set! injection.self))

((execute_statement
  statement: (string) @injection.content)
  (#match? @injection.content "^\"\"\"")
  (#offset! @injection.content 0 3 0 -3)
  (#set! injection.self))

((execute_statement
  statement: (string) @injection.content)
  (#match? @injection.content "^'([^']|'[^'])")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.self))

((execute_statement
  statement: (string) @injection.content)
  (#match? @injection.content "^[rRbB]'''")
  (#offset! @injection.content 0 4 0 -3)
  (#set! injection.self))

((execute_statement
  statement: (string) @injection.content)
  (#match? @injection.content "^[rRbB]\"\"\"")
  (#offset! @injection.content 0 4 0 -3)
  (#set! injection.self))

((execute_statement
  statement: (string) @injection.content)
  (#match? @injection.content "^[rRbB]'([^']|'[^'])")
  (#offset! @injection.content 0 2 0 -1)
  (#set! injection.self))

((execute_statement
  statement: (string) @injection.content)
  (#match? @injection.content "^[rRbB][rRbB]'''")
  (#offset! @injection.content 0 5 0 -3)
  (#set! injection.self))

((execute_statement
  statement: (string) @injection.content)
  (#match? @injection.content "^[rRbB][rRbB]\"\"\"")
  (#offset! @injection.content 0 5 0 -3)
  (#set! injection.self))

((execute_statement
  statement: (string) @injection.content)
  (#match? @injection.content "^[rRbB][rRbB]'([^']|'[^'])")
  (#offset! @injection.content 0 3 0 -1)
  (#set! injection.self))

((execute_statement
  statement: (string) @injection.content)
  (#match? @injection.content "^\\$\\$")
  (#offset! @injection.content 0 2 0 -2)
  (#set! injection.self))
