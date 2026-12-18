; The highlights of the small Dart grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "class")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(documentation_comment) @comment.documentation

[
  (string)
  (raw_string)
] @string

(escape_sequence) @string.escape

(symbol) @string.special.symbol

(number) @number

(boolean) @boolean

(null) @constant.builtin

[
  (operator)
  "=>"
] @operator

(annotation) @attribute

[
  ","
  ";"
  ":"
  "."
  "?."
  ".."
  "?.."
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
    "$"
    "${"
    "}"
  ] @punctuation.special)

(identifier) @variable

; A name that starts with a capital letter is a type, and a name in
; capitals with no lower case letter is a constant.
((identifier) @type
  (#match? @type "^[A-Z]"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

((identifier) @type.builtin
  (#any-of? @type.builtin "bool" "double" "dynamic" "int" "num"))

; The built-in identifiers and the words that are keywords only in some
; places.
((identifier) @keyword
  (#any-of? @keyword
    "abstract" "as" "async" "await" "base" "covariant" "deferred" "export"
    "extension" "external" "factory" "get" "hide" "implements" "import"
    "interface" "late" "library" "mixin" "of" "on" "operator" "part"
    "required" "sealed" "set" "show" "static" "sync" "typedef" "when"
    "yield"))

((identifier) @keyword.import
  (#any-of? @keyword.import
    "deferred" "export" "hide" "import" "library" "part" "show"))

((identifier) @keyword.modifier
  (#any-of? @keyword.modifier
    "abstract" "base" "covariant" "external" "late" "required" "sealed"
    "static"))

((identifier) @keyword.coroutine
  (#any-of? @keyword.coroutine "async" "await" "sync" "yield"))

((identifier) @keyword.type
  (#any-of? @keyword.type "extension" "mixin" "typedef"))

((identifier) @keyword.exception
  (#eq? @keyword.exception "on"))

(keyword) @keyword

(keyword
  [
    "this"
    "super"
  ]) @variable.builtin

(keyword
  "void") @type.builtin

(keyword
  "return") @keyword.return

(keyword
  [
    "if"
    "else"
    "switch"
    "case"
    "default"
  ]) @keyword.conditional

(keyword
  [
    "for"
    "while"
    "do"
    "break"
    "continue"
  ]) @keyword.repeat

(keyword
  [
    "try"
    "catch"
    "finally"
    "throw"
    "rethrow"
  ]) @keyword.exception

(keyword
  [
    "class"
    "enum"
  ]) @keyword.type

(keyword
  [
    "in"
    "is"
    "new"
  ]) @keyword.operator

(keyword
  [
    "const"
    "final"
    "var"
  ]) @keyword.storage

; The calls, the methods and the properties.
(call
  name: (identifier) @function.call)

; A call of a name in capitals, as in Point(1, 2), makes an object.
(call
  name: (identifier) @constructor
  (#match? @constructor "^[A-Z]"))

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.method.call))

; The parameters of a function: a name after a type, at the end of a part
; of a group, as in (int a, String b).
(call
  (element
    (identifier)
    .
    (identifier) @variable.parameter .))

(list
  (element
    (identifier)
    .
    (identifier) @variable.parameter .))

; A parameter after a generic type or a nullable type, as in
; f(List<int> xs, int? n).
(call
  (element
    (operator) @operator
    .
    (identifier) @variable.parameter .
    (#any-of? @operator ">" "?")))

; A function or a method that the program declares, as in f() { ... },
; f() => x or f() async { ... }.
((call
  name: (identifier) @function)
  .
  [
    (block)
    "=>"
  ]
  (#not-match? @function "^[A-Z]"))

((call
  name: (identifier) @function)
  .
  (identifier) @keyword.coroutine
  .
  [
    (block)
    "=>"
  ]
  (#any-of? @keyword.coroutine "async" "sync")
  (#not-match? @function "^[A-Z]"))

; A getter or a setter, as in double get length => x.
(program
  (identifier) @keyword
  .
  (identifier) @function
  (#any-of? @keyword "get" "set"))

(element
  (identifier) @keyword
  .
  (identifier) @function
  (#any-of? @keyword "get" "set"))

; The name of a type that a declaration makes, as in class Point.
((keyword
  [
    "class"
    "enum"
  ])
  .
  (identifier) @type)

; The key of a map or a named argument, as in {'a': 1} or f(name: x).
(call
  (element
    .
    (identifier) @property
    .
    ":"))
