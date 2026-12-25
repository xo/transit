; The highlights of the small COBOL grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword in lower case, if a pattern needs it. So
; a pattern such as (keyword "perform") finds one keyword in any case. When
; two patterns capture one node, the last one counts, so a pattern for a
; place comes after the pattern for the node.

[
  (comment)
  (sequence_number)
] @comment

(directive) @keyword.directive

(comment_entry) @string.documentation

(string) @string

(number) @number

(constant) @constant.builtin

(boolean) @boolean

(picture) @string.special

(operator) @operator

[
  "."
  ","
  ";"
] @punctuation.delimiter

[
  "("
  ")"
] @punctuation.bracket

(identifier) @variable

(keyword) @keyword

(keyword
  [
    "class-id"
    "function-id"
    "interface-id"
    "method-id"
    "program-id"
    "division"
    "section"
  ]) @keyword.type

(keyword
  [
    "else"
    "end-evaluate"
    "end-if"
    "evaluate"
    "if"
    "then"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "end-perform"
    "perform"
    "times"
    "until"
    "varying"
  ]) @keyword.repeat

(keyword
  [
    "exit"
    "goback"
    "returning"
    "return"
    "stop"
  ]) @keyword.return

(keyword
  [
    "copy"
    "replace"
  ]) @keyword.import

(keyword
  [
    "call"
    "function"
    "invoke"
  ]) @keyword.function

(keyword
  [
    "and"
    "not"
    "or"
    "xor"
  ]) @keyword.operator

(keyword
  [
    "catch"
    "end-try"
    "finally"
    "raise"
    "raising"
    "try"
  ]) @keyword.exception

; The words of USAGE that name a type.
(keyword
  [
    "binary"
    "comp"
    "comp-1"
    "comp-2"
    "comp-3"
    "comp-4"
    "comp-5"
    "computational"
    "computational-3"
    "index"
    "packed-decimal"
  ]) @type.builtin

; EXEC SQL and END-EXEC around a text of SQL.
(keyword
  [
    "end-exec"
    "exec"
    "exec sql"
  ]) @keyword.directive

; The name of a paragraph, which is a name between two periods. A comment
; or a sequence number can come before the name.
("."
  .
  (identifier) @function
  .
  ".")

([
  (comment)
  (sequence_number)
]
  .
  (identifier) @function
  .
  ".")

; The name of a section, as in MAIN-LOGIC SECTION.
((identifier) @function
  .
  (keyword
    "section"))

; The name of a program, a class or a method, as in PROGRAM-ID. HELLO.
((keyword
  [
    "class-id"
    "function-id"
    "interface-id"
    "method-id"
    "program-id"
  ])
  .
  "."
  .
  (identifier) @module)

((keyword
  "end")
  .
  (keyword
    [
      "class"
      "function"
      "method"
      "program"
    ])
  .
  (identifier) @module)

; The name of a copybook, as in COPY CUSTREC.
((keyword
  "copy")
  .
  (identifier) @module)

; The file of a file description, as in FD CUSTOMER-FILE.
((keyword
  [
    "fd"
    "sd"
  ])
  .
  (identifier) @type.definition)

; The name of a paragraph after PERFORM, THRU or GO TO.
((keyword
  [
    "perform"
    "through"
    "thru"
  ])
  .
  (identifier) @function.call)

((keyword
  "go")
  .
  (keyword
    "to")
  .
  (identifier) @function.call)

; A loop with a count, as in PERFORM WS-COUNT TIMES.
((keyword
  "perform")
  .
  (identifier) @variable
  .
  (keyword
    "times"))

; The name of a function, as in FUNCTION UPPER-CASE (X).
((keyword
  "function")
  .
  (identifier) @function.builtin)
