; The injections of the small AppleScript grammar. xo wrote this file
; (D145).
;
; The string after do shell script goes to the grammar shell, and the string
; after do JavaScript goes to the grammar javascriptlite.

((command
  "do shell script")
  .
  (string
    (string_content) @injection.content)
  (#set! injection.language "shell"))

((command
  "do javascript")
  .
  (string
    (string_content) @injection.content)
  (#set! injection.language "javascriptlite"))
