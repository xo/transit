; The highlights of the small Swift grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "func") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

; A doc comment: ///, or /** but not /**/.
((comment) @comment.documentation
  (#match? @comment.documentation "^(///|/[*][*][^*/])"))

(shebang) @keyword.directive

[
  (string)
  (raw_string)
] @string

(escape_sequence) @string.escape

(interpolation
  [
    "\\("
    ")"
  ] @punctuation.special)

(number) @number

[
  (true)
  (false)
] @boolean

(nil) @constant.builtin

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

; A name that starts with a capital is a type.
((identifier) @type
  (#match? @type "^[A-Z]"))

((identifier) @type.builtin
  (#any-of? @type.builtin
    "AnyObject" "Array" "Bool" "Character" "Dictionary" "Double" "Float"
    "Int" "Int8" "Int16" "Int32" "Int64" "Never" "Optional" "Set" "String"
    "UInt" "UInt8" "UInt16" "UInt32" "UInt64" "Void"))

; The contextual keywords that a program seldom uses as names.
((identifier) @keyword
  (#any-of? @keyword
    "async" "didSet" "get" "set" "some" "willSet"))

((identifier) @keyword.modifier
  (#any-of? @keyword.modifier
    "actor" "convenience" "dynamic" "final" "indirect" "isolated" "lazy"
    "mutating" "nonisolated" "nonmutating" "open" "override" "required"
    "unowned" "weak"))

(shorthand_argument) @variable.builtin

(keyword) @keyword

(keyword
  "func") @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "case"
    "default"
    "else"
    "guard"
    "if"
    "switch"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "fallthrough"
    "for"
    "repeat"
    "while"
  ]) @keyword.repeat

(keyword
  "import") @keyword.import

(keyword
  [
    "catch"
    "do"
    "rethrows"
    "throw"
    "throws"
    "try"
  ]) @keyword.exception

(keyword
  [
    "associatedtype"
    "class"
    "enum"
    "extension"
    "protocol"
    "struct"
    "typealias"
  ]) @keyword.type

(keyword
  [
    "fileprivate"
    "inout"
    "internal"
    "private"
    "public"
    "static"
  ]) @keyword.modifier

(keyword
  [
    "as"
    "in"
    "is"
  ]) @keyword.operator

(keyword
  "await") @keyword.coroutine

(keyword
  [
    "self"
    "super"
  ]) @variable.builtin

(keyword
  [
    "Any"
    "Self"
  ]) @type.builtin

(attribute) @attribute

(directive) @keyword.directive

(key_path
  "\\" @operator)

(call
  name: (identifier) @function.call)

(member
  (identifier) @variable.member)

(member
  (call
    name: (identifier) @function.method.call))

; A call with only a closure, as in items.sorted { ... }.
((member
  (identifier) @function.method.call)
  .
  (block))

; The name of a module after import.
((keyword
  "import")
  .
  (identifier) @module)

; The name of a type that a declaration makes, as in struct Point.
((keyword
  [
    "class"
    "enum"
    "extension"
    "protocol"
    "struct"
    "typealias"
  ])
  .
  (identifier) @type)

; The name of a function, as in func f() or func f<T>().
((keyword
  "func")
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

; The parameters of a function: the names of a part between two commas,
; before a :, as in (_ x: Int) or (label y: Int).
(call
  (element
    .
    (identifier) @variable.parameter
    .
    ":"))

(call
  (element
    .
    (identifier) @variable.parameter
    .
    (identifier) @variable.parameter
    .
    ":"))

(list
  (element
    .
    (identifier) @variable.parameter
    .
    (identifier) @variable.parameter
    .
    ":"))

; The parameters of a closure, as in { a, b in ... }.
(block
  (element
    .
    (identifier) @variable.parameter
    .
    (keyword
      "in")))
