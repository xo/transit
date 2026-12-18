; The highlights of the small C grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt, and the names of the
; fixture grammar c where that grammar has one.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "struct") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

[
  (string)
  (system_lib_string)
] @string

(escape_sequence) @string.escape

(char) @character

(number) @number

(operator) @operator

"->" @operator

[
  ","
  ";"
  ":"
  "."
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(identifier) @variable

; A name in capitals is a constant or a macro, as in the fixture grammar c.
((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

; A name of a type of the standard library, such as size_t or FILE.
((identifier) @type
  (#match? @type "_t$"))

((identifier) @type
  (#any-of? @type "FILE" "va_list" "jmp_buf" "fpos_t"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "NULL" "nullptr"))

(primitive_type) @type.builtin

(keyword) @keyword

(keyword
  "return") @keyword.return

(keyword
  [
    "case"
    "default"
    "else"
    "if"
    "switch"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "do"
    "for"
    "goto"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "enum"
    "struct"
    "typedef"
    "union"
  ]) @keyword.type

(keyword
  [
    "_Alignas"
    "_Atomic"
    "_Noreturn"
    "_Thread_local"
    "alignas"
    "auto"
    "const"
    "constexpr"
    "extern"
    "inline"
    "register"
    "restrict"
    "static"
    "thread_local"
    "volatile"
  ]) @keyword.modifier

(keyword
  [
    "_Alignof"
    "alignof"
    "sizeof"
    "typeof"
    "typeof_unqual"
  ]) @keyword.operator

[
  (preproc_directive)
  (preproc_define)
] @keyword.directive

(preproc_include
  (preproc_directive) @keyword.import)

(message) @string

(call
  name: (identifier) @function.call)

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.call))

; The name of a macro, as in #define N 10 or #define F(x) x.
((preproc_define)
  .
  (identifier) @constant)

((preproc_define)
  .
  (call
    name: (identifier) @function.special))

; The name of a function that a declaration or a definition makes, as in
; int f(void) or static size_t g(void).
((primitive_type)
  .
  (call
    name: (identifier) @function))

(translation_unit
  (identifier)
  .
  (call
    name: (identifier) @function))

; The name of a type after struct, union or enum.
((keyword
  [
    "enum"
    "struct"
    "union"
  ])
  .
  (identifier) @type)

; The label after goto.
((keyword
  "goto")
  .
  (identifier) @label)
