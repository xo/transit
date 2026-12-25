; The highlights of the small Luau grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "function") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

; A directive, as in --!strict.
((comment) @keyword.directive
  (#match? @keyword.directive "^--!"))

(hash_bang_line) @keyword.directive

[
  (string)
  (interpolated_string)
] @string

(escape_sequence) @string.escape

(number) @number

[
  (true)
  (false)
] @boolean

(nil) @constant.builtin

(vararg) @punctuation.special

(operator) @operator

[
  ","
  ";"
  "."
  ":"
  "::"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(interpolation
  [
    "{"
    "}"
  ] @punctuation.special)

(identifier) @variable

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

; A name before a colon, a comma or a semicolon is not a call. An anchor
; skips an anonymous node, so the patterns above also find the x of
; local x: { number }.
((identifier) @variable
  .
  ":")

((identifier) @variable
  .
  ",")

((identifier) @variable
  .
  ";")

((identifier) @function.builtin
  (#eq? @function.builtin "require"))

; A name in capitals is a constant.
((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

((identifier) @variable.builtin
  (#any-of? @variable.builtin "_G" "_VERSION" "game" "script" "self" "workspace"))

; The names of the basic types that no value has.
((identifier) @type.builtin
  (#any-of? @type.builtin "any" "boolean" "never" "number" "unknown"))

(keyword) @keyword

(keyword
  "function") @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "else"
    "elseif"
    "if"
    "then"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "for"
    "repeat"
    "until"
    "while"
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

; The functions of the standard library.
((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "assert" "collectgarbage" "delay" "error" "gcinfo" "getfenv"
    "getmetatable" "ipairs" "loadstring" "newproxy" "next" "pairs" "pcall"
    "print" "rawequal" "rawget" "rawlen" "rawset" "require" "select"
    "setfenv" "setmetatable" "spawn" "tonumber" "tostring" "type" "typeof"
    "unpack" "wait" "warn" "xpcall"))

; A method, as in part:Destroy().
(chunk
  ":"
  .
  (call
    name: (identifier) @function.method.call))

(element
  ":"
  .
  (call
    name: (identifier) @function.method.call))

; A type after a colon, an arrow, a cast or one of the signs | and &, as in
; x: number, (T) -> U or x :: Part. With the parent chunk, a list of
; anonymous nodes before an anchor finds no name that another name follows,
; so the pattern has no parent.
([
  ":"
  "::"
]
  .
  (identifier) @type)

((operator
  [
    "->"
    "|"
    "&"
  ])
  .
  (identifier) @type)

; The type in a module, as in x: React.Node.
(chunk
  ":"
  .
  (identifier)
  .
  (field
    (identifier) @type))

(element
  ":"
  .
  (identifier)
  .
  (field
    (identifier) @type))

((identifier) @type.builtin
  .
  (operator
    [
      "?"
      "|"
      "&"
    ])
  (#any-of? @type.builtin "buffer" "string" "thread" "vector"))

([
  ":"
  "::"
]
  .
  (identifier) @type.builtin
  (#any-of? @type.builtin
    "any" "boolean" "buffer" "never" "number" "string" "thread" "unknown"
    "vector"))

((operator
  [
    "="
    "->"
    "|"
    "&"
  ])
  .
  (identifier) @type.builtin
  (#any-of? @type.builtin
    "any" "boolean" "buffer" "never" "number" "string" "thread" "unknown"
    "vector"))

; The type of a value in a part of its own, as in {string} or (string) -> ().
(element
  .
  (identifier) @type.builtin
  .
  (#any-of? @type.builtin "buffer" "string" "thread" "vector"))

; The modules of the standard library, as in string.format("%d", 1).
(chunk
  (identifier) @module.builtin
  .
  (field)
  (#any-of? @module.builtin
    "bit32" "buffer" "coroutine" "debug" "math" "os" "string" "table" "task"
    "utf8" "vector"))

(element
  (identifier) @module.builtin
  .
  (field)
  (#any-of? @module.builtin
    "bit32" "buffer" "coroutine" "debug" "math" "os" "string" "table" "task"
    "utf8" "vector"))

; The words type and export, and the name of the type, as in
; export type Point = { x: number }. One pattern captures the words and the
; name, because the highlighter can lose a capture of a second pattern.
(chunk
  (identifier) @keyword.type
  .
  (identifier) @type.definition
  (#eq? @keyword.type "type"))

(chunk
  (identifier) @keyword.import
  .
  (identifier) @keyword.type
  .
  (identifier) @type.definition
  (#eq? @keyword.import "export")
  (#eq? @keyword.type "type"))

(chunk
  (identifier) @keyword.type
  .
  (keyword
    "function")
  (#eq? @keyword.type "type"))

(chunk
  (identifier) @keyword.import
  .
  (identifier) @keyword.type
  .
  (keyword
    "function")
  (#eq? @keyword.import "export")
  (#eq? @keyword.type "type"))

; The name of a function, as in function f(), function M.f() or
; function M:f().
((keyword
  "function")
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

((keyword
  "function")
  .
  (identifier) @variable
  .
  (field))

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
  (field)
  .
  (field
    (call
      name: (identifier) @function)))

((keyword
  "function")
  .
  (identifier) @variable
  .
  ":"
  .
  (call
    name: (identifier) @function.method))

; The parameters of a function.
((keyword
  "function")
  .
  [
    (call
      (element
        .
        (identifier) @variable.parameter))
    (list
      (element
        .
        (identifier) @variable.parameter))
  ])

((keyword
  "function")
  .
  (identifier)
  .
  (field
    (call
      (element
        .
        (identifier) @variable.parameter))))

((keyword
  "function")
  .
  (identifier)
  .
  ":"
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

; A name before a colon in parentheses is a parameter, as in
; function f<T>(a: T) or (x: number) -> string.
(list
  (element
    .
    (identifier) @variable.parameter
    .
    ":"))

; An attribute of a function, as in @native.
(attribute
  "@" @attribute)

(attribute
  (identifier) @attribute)

(attribute
  (array
    (element
      .
      (identifier) @attribute)))

; The access of a field in the type of a table, as in { read x: number }.
(table
  (element
    .
    (identifier) @keyword.modifier
    .
    [
      (identifier) @property
      (array)
    ])
  (#any-of? @keyword.modifier "read" "write"))

; The key of a field of a table, as in { key = 1 }, or of the type of a
; table, as in { key: number }.
(table
  (element
    .
    (identifier) @property
    .
    [
      ":"
      (operator
        "=")
    ]))

; self, also where it is a parameter.
((identifier) @variable.builtin
  (#eq? @variable.builtin "self"))
