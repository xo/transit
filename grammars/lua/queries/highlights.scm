; The highlights of the small Lua grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as
; (keyword "function") finds one keyword. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(hash_bang_line) @keyword.directive

(string) @string

(escape_sequence) @string.escape

(number) @number

[
  (true)
  (false)
] @boolean

(nil) @constant.builtin

(vararg) @punctuation.special

(label) @label

(attribute) @attribute

(operator) @operator

[
  ","
  ";"
  "."
  ":"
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

; A name in capitals is a constant.
((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

((identifier) @variable.builtin
  (#eq? @variable.builtin "self"))

(keyword) @keyword

(keyword
  "function") @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "if"
    "then"
    "else"
    "elseif"
  ]) @keyword.conditional

(keyword
  [
    "for"
    "while"
    "repeat"
    "until"
    "break"
  ]) @keyword.repeat

(keyword
  [
    "and"
    "not"
    "or"
  ]) @keyword.operator

(field
  (identifier) @variable.member)

(call
  name: (identifier) @function.call)

(field
  (call
    name: (identifier) @function.method.call))

(method
  (identifier) @function.method.call)

(method
  (call
    name: (identifier) @function.method.call))

; A call with a string or a table and no parentheses, as in require "x" or
; f{...}.
(chunk
  (identifier) @function.call
  .
  [
    (string)
    (table)
  ])

(element
  (identifier) @function.call
  .
  [
    (string)
    (table)
  ])

(chunk
  (field
    (identifier) @function.method.call)
  .
  [
    (string)
    (table)
  ])

(element
  (field
    (identifier) @function.method.call)
  .
  [
    (string)
    (table)
  ])

; The functions and the modules of the standard library.
((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "assert" "collectgarbage" "dofile" "error" "getmetatable" "ipairs" "load"
    "loadfile" "next" "pairs" "pcall" "print" "rawequal" "rawget" "rawlen"
    "rawset" "require" "select" "setmetatable" "tonumber" "tostring" "type"
    "unpack" "xpcall"))

((identifier) @function.builtin
  (#eq? @function.builtin "require"))

(chunk
  (identifier) @module.builtin
  .
  (field)
  (#any-of? @module.builtin
    "coroutine" "debug" "io" "math" "os" "package" "string" "table" "utf8"))

(element
  (identifier) @module.builtin
  .
  (field)
  (#any-of? @module.builtin
    "coroutine" "debug" "io" "math" "os" "package" "string" "table" "utf8"))

; The name of a function, as in function f(), function M.f() or
; function M:f().
((keyword
  "function")
  .
  (call
    name: (identifier) @function))

((keyword
  "function")
  .
  (identifier)
  .
  (field
    (call
      name: (identifier) @function)))

((keyword
  "function")
  .
  (identifier)
  .
  (method
    (call
      name: (identifier) @function.method)))

; The parameters of a function.
((keyword
  "function")
  .
  [
    (call
      (element
        (identifier) @variable.parameter))
    (list
      (element
        (identifier) @variable.parameter))
  ])

((keyword
  "function")
  .
  (identifier)
  .
  [
    (field
      (call
        (element
          (identifier) @variable.parameter)))
    (method
      (call
        (element
          (identifier) @variable.parameter)))
  ])

; The name after goto.
((keyword
  "goto")
  .
  (identifier) @label)

; The key of a field of a table, as in { key = 1 }.
(table
  (element
    .
    (identifier) @property
    .
    (operator) @_op
    (#eq? @_op "=")))
