; The injections of the PostgreSQL grammar. xo wrote this file with the
; grammar (D122). The body of a function, a procedure or a DO block is in the
; language that LANGUAGE names: PL/pgSQL goes to the grammar plpgsql, SQL
; goes to this grammar, PL/Python goes to python, PL/v8 and PL/JS go to
; javascript, and PL/sh goes to bash (D153). The code of DO without LANGUAGE
; is PL/pgSQL.
;
; A body in dollar quotes gives its text. A body in single quotes gives the
; text between its quotes, with #offset!, which a consumer reads with the
; option WithOffset of the package inject. A quote in such a body is doubled.
; The function Replacer of the package postgres makes the quotes single, with
; the option WithReplacer of the package inject.


; plpgsql

((create_function_statement
  language: (_) @_language
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content)))
  (#match? @_language "^(?i)['\"]?plpgsql['\"]?$")
  (#set! injection.language "plpgsql"))

((create_function_statement
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content))
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?plpgsql['\"]?$")
  (#set! injection.language "plpgsql"))

((do_statement
  language: (_) @_language
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content)))
  (#match? @_language "^(?i)['\"]?plpgsql['\"]?$")
  (#set! injection.language "plpgsql"))

((do_statement
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content))
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?plpgsql['\"]?$")
  (#set! injection.language "plpgsql"))

((create_function_statement
  language: (_) @_language
  body: (function_body
    (string) @injection.content))
  (#match? @_language "^(?i)['\"]?plpgsql['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "plpgsql"))

((create_function_statement
  body: (function_body
    (string) @injection.content)
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?plpgsql['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "plpgsql"))

((do_statement
  language: (_) @_language
  body: (function_body
    (string) @injection.content))
  (#match? @_language "^(?i)['\"]?plpgsql['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "plpgsql"))

((do_statement
  body: (function_body
    (string) @injection.content)
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?plpgsql['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "plpgsql"))

; SQL

((create_function_statement
  language: (_) @_language
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content)))
  (#match? @_language "^(?i)['\"]?sql['\"]?$")
  (#set! injection.language "postgres"))

((create_function_statement
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content))
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?sql['\"]?$")
  (#set! injection.language "postgres"))

((do_statement
  language: (_) @_language
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content)))
  (#match? @_language "^(?i)['\"]?sql['\"]?$")
  (#set! injection.language "postgres"))

((do_statement
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content))
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?sql['\"]?$")
  (#set! injection.language "postgres"))

((create_function_statement
  language: (_) @_language
  body: (function_body
    (string) @injection.content))
  (#match? @_language "^(?i)['\"]?sql['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "postgres"))

((create_function_statement
  body: (function_body
    (string) @injection.content)
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?sql['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "postgres"))

((do_statement
  language: (_) @_language
  body: (function_body
    (string) @injection.content))
  (#match? @_language "^(?i)['\"]?sql['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "postgres"))

((do_statement
  body: (function_body
    (string) @injection.content)
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?sql['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "postgres"))

; PL/Python

((create_function_statement
  language: (_) @_language
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content)))
  (#match? @_language "^(?i)['\"]?plpython[23]?u['\"]?$")
  (#set! injection.language "python"))

((create_function_statement
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content))
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?plpython[23]?u['\"]?$")
  (#set! injection.language "python"))

((do_statement
  language: (_) @_language
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content)))
  (#match? @_language "^(?i)['\"]?plpython[23]?u['\"]?$")
  (#set! injection.language "python"))

((do_statement
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content))
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?plpython[23]?u['\"]?$")
  (#set! injection.language "python"))

((create_function_statement
  language: (_) @_language
  body: (function_body
    (string) @injection.content))
  (#match? @_language "^(?i)['\"]?plpython[23]?u['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "python"))

((create_function_statement
  body: (function_body
    (string) @injection.content)
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?plpython[23]?u['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "python"))

((do_statement
  language: (_) @_language
  body: (function_body
    (string) @injection.content))
  (#match? @_language "^(?i)['\"]?plpython[23]?u['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "python"))

((do_statement
  body: (function_body
    (string) @injection.content)
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?plpython[23]?u['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "python"))

; PL/v8 and PL/JS

((create_function_statement
  language: (_) @_language
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content)))
  (#match? @_language "^(?i)['\"]?pl(v8|js)u?['\"]?$")
  (#set! injection.language "javascript"))

((create_function_statement
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content))
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?pl(v8|js)u?['\"]?$")
  (#set! injection.language "javascript"))

((do_statement
  language: (_) @_language
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content)))
  (#match? @_language "^(?i)['\"]?pl(v8|js)u?['\"]?$")
  (#set! injection.language "javascript"))

((do_statement
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content))
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?pl(v8|js)u?['\"]?$")
  (#set! injection.language "javascript"))

((create_function_statement
  language: (_) @_language
  body: (function_body
    (string) @injection.content))
  (#match? @_language "^(?i)['\"]?pl(v8|js)u?['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "javascript"))

((create_function_statement
  body: (function_body
    (string) @injection.content)
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?pl(v8|js)u?['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "javascript"))

((do_statement
  language: (_) @_language
  body: (function_body
    (string) @injection.content))
  (#match? @_language "^(?i)['\"]?pl(v8|js)u?['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "javascript"))

((do_statement
  body: (function_body
    (string) @injection.content)
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?pl(v8|js)u?['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "javascript"))

; PL/sh

((create_function_statement
  language: (_) @_language
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content)))
  (#match? @_language "^(?i)['\"]?plsh['\"]?$")
  (#set! injection.language "bash"))

((create_function_statement
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content))
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?plsh['\"]?$")
  (#set! injection.language "bash"))

((do_statement
  language: (_) @_language
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content)))
  (#match? @_language "^(?i)['\"]?plsh['\"]?$")
  (#set! injection.language "bash"))

((do_statement
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content))
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?plsh['\"]?$")
  (#set! injection.language "bash"))

((create_function_statement
  language: (_) @_language
  body: (function_body
    (string) @injection.content))
  (#match? @_language "^(?i)['\"]?plsh['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "bash"))

((create_function_statement
  body: (function_body
    (string) @injection.content)
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?plsh['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "bash"))

((do_statement
  language: (_) @_language
  body: (function_body
    (string) @injection.content))
  (#match? @_language "^(?i)['\"]?plsh['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "bash"))

((do_statement
  body: (function_body
    (string) @injection.content)
  language: (_) @_language)
  (#match? @_language "^(?i)['\"]?plsh['\"]?$")
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "bash"))

; DO with no LANGUAGE

((do_statement
  body: (function_body
    (dollar_quoted_string
      (string_content) @injection.content))
  !language)
  (#set! injection.language "plpgsql"))

((do_statement
  body: (function_body
    (string) @injection.content)
  !language)
  (#match? @injection.content "^'")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "plpgsql"))
