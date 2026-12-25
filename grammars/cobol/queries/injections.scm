; The injections of the small COBOL grammar. xo wrote this file (D145).
;
; The text between EXEC SQL and END-EXEC goes to the grammar sql.

((sql_content) @injection.content
  (#set! injection.language "sql"))
