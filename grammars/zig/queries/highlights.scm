; The highlights of the small Zig grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "fn") finds one keyword. When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

(doc_comment) @comment.documentation

[
  (string)
  (multiline_string)
] @string

(escape_sequence) @string.escape

(character) @character

(number) @number

(operator) @operator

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

; A name in the style of a type, as in ArrayList, and a name in capitals, as
; in MAX_LEN.
((identifier) @type
  (#match? @type "^[A-Z][A-Z0-9_]*[a-z][A-Za-z0-9_]*$"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

; The primitive types of Zig, and the integer types of any width, as in u7.
((identifier) @type.builtin
  (#match? @type.builtin "^[iu][0-9]+$"))

((identifier) @type.builtin
  (#any-of? @type.builtin
    "isize" "usize" "c_char" "c_short" "c_ushort" "c_int" "c_uint" "c_long"
    "c_ulong" "c_longlong" "c_ulonglong" "c_longdouble" "f16" "f32" "f64"
    "f80" "f128" "bool" "anyopaque" "void" "noreturn" "type" "anyerror"
    "comptime_int" "comptime_float"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "null" "undefined"))

(builtin) @function.builtin

(keyword) @keyword

(keyword
  "fn") @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "else"
    "if"
    "orelse"
    "switch"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "for"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "catch"
    "errdefer"
    "try"
  ]) @keyword.exception

(keyword
  [
    "and"
    "or"
  ]) @keyword.operator

(keyword
  [
    "enum"
    "error"
    "opaque"
    "struct"
    "union"
  ]) @keyword.type

(keyword
  [
    "const"
    "var"
  ]) @keyword.storage

(keyword
  [
    "align"
    "allowzero"
    "comptime"
    "export"
    "extern"
    "inline"
    "noalias"
    "noinline"
    "packed"
    "pub"
    "threadlocal"
    "volatile"
  ]) @keyword.modifier

(keyword
  [
    "async"
    "await"
    "nosuspend"
    "resume"
    "suspend"
  ]) @keyword.coroutine

(call
  name: (identifier) @function.call)

(selector
  (identifier) @variable.member)

(selector
  (call
    name: (identifier) @function.method.call))

; The name of a function, as in fn add(a: u32).
((keyword
  "fn")
  .
  (call
    name: (identifier) @function))

; The parameters of a function: the first name of a part between two commas
; is a parameter when a type comes after it.
((keyword
  "fn")
  .
  (call
    (element
      .
      (identifier) @variable.parameter
      .
      (_))))

; A label, as in blk: { or outer: while, and the label of a jump, as in
; break :blk. A name and a colon before another keyword are a field or a
; parameter and its type, as in x: comptime T.
(label) @label

(labeled
  label: (label) @variable)

(labeled
  label: (label) @label
  (block))

(labeled
  label: (label) @label
  (keyword
    [
      "for"
      "inline"
      "switch"
      "while"
    ]))

; The names of an error set, as in error{ OutOfMemory }, and an error, as in
; error.OutOfMemory.
((keyword
  "error")
  .
  (block
    (element
      (identifier) @constant)))

((keyword
  "error")
  .
  (selector
    (identifier) @constant))

; The name of a test, as in test "add".
((keyword
  "test")
  .
  (string) @string.special)
