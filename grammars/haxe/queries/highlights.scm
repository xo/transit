; The highlights of the small Haxe grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "class") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

; A comment of the documentation, as in /** Returns the name. */.
((comment) @comment.documentation
  (#match? @comment.documentation "^/[*][*]"))

(string) @string

(escape_sequence) @string.escape

(interpolation
  [
    "${"
    "}"
  ] @punctuation.special)

(regex) @string.regexp

(number) @number

(boolean) @boolean

(null) @constant.builtin

(operator) @operator

(member
  "*" @operator)

[
  ","
  ";"
  ":"
  "."
  "?."
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
] @punctuation.bracket

(block
  [
    "{"
    "}"
  ] @punctuation.bracket)

(metadata) @attribute

(directive) @keyword.directive

(identifier) @variable

; A name that starts with a capital letter is a type, and a name in capitals
; is a constant.
((identifier) @type
  (#match? @type "^[A-Z]"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

((identifier) @type.builtin
  (#any-of? @type.builtin "Any" "Bool" "Dynamic" "Float" "Int" "String" "Void"))

; A reification of a macro, as in $v{x}.
((identifier) @variable.special
  (#match? @variable.special "^[$]"))

; A name in a string, as in 'Hello $name'.
(interpolation
  (identifier) @variable)

(keyword) @keyword

(keyword
  "function") @keyword.function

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
    "in"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "catch"
    "throw"
    "try"
  ]) @keyword.exception

(keyword
  [
    "import"
    "package"
    "using"
  ]) @keyword.import

(keyword
  [
    "class"
    "enum"
    "extends"
    "implements"
    "interface"
    "typedef"
  ]) @keyword.type

(keyword
  [
    "abstract"
    "dynamic"
    "extern"
    "final"
    "inline"
    "macro"
    "overload"
    "override"
    "private"
    "public"
    "static"
  ]) @keyword.modifier

(keyword
  [
    "cast"
    "new"
    "untyped"
  ]) @keyword.operator

(keyword
  [
    "super"
    "this"
  ]) @variable.builtin

; The words from and to of an abstract, and the operator is.
((identifier) @keyword
  .
  (identifier)
  (#any-of? @keyword "from" "is" "to"))

(member
  (identifier) @property)

((member
  (identifier) @type)
  (#match? @type "^[A-Z]"))

((member
  (identifier) @constant)
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#eq? @function.builtin "trace"))

; A call of a name in capitals makes a value of a class or an enum, as in
; new Point(1, 2).
((call
  name: (identifier) @constructor)
  (#match? @constructor "^[A-Z]"))

(member
  (call
    name: (identifier) @function.method.call))

; The name of a function that a declaration makes, as in function run() or
; function id<T>(x:T).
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
  (keyword
    "new") @constructor)

; A parameter with a type, as in (x:Int) or (?x:Int).
(call
  (element
    .
    (identifier) @variable.parameter
    .
    ":"))

(call
  (element
    .
    (operator)
    .
    (identifier) @variable.parameter
    .
    ":"))

(list
  (element
    .
    (identifier) @variable.parameter
    .
    ":"))

(list
  (element
    .
    (operator)
    .
    (identifier) @variable.parameter
    .
    ":"))

; The key of an object, as in {name: "x"}, and a field of a structure type,
; as in {name:String, ?age:Int}.
(block
  (element
    .
    (identifier) @property
    .
    ":"))

(block
  (element
    .
    (operator)
    .
    (identifier) @property
    .
    ":"))

; The name of a type that a declaration makes, as in class Main or abstract
; Level(Int).
((keyword
  [
    "abstract"
    "class"
    "enum"
    "interface"
    "typedef"
  ])
  .
  [
    (identifier) @type.definition
    (call
      name: (identifier) @type.definition)
  ])

; The name of a package, as in package app.model or import haxe.Json.
((keyword
  [
    "import"
    "package"
    "using"
  ])
  .
  (identifier) @module
  (#match? @module "^[a-z]"))

((keyword
  [
    "import"
    "package"
    "using"
  ])
  .
  (identifier)
  .
  (member
    (identifier) @module)
  (#match? @module "^[a-z]"))

((keyword
  [
    "import"
    "package"
    "using"
  ])
  .
  (identifier)
  .
  (member)
  .
  (member
    (identifier) @module)
  (#match? @module "^[a-z]"))
