; The highlights of the small Groovy grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "def")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(shebang) @comment

[
  (string)
  (gstring)
  (dollar_slashy_string)
] @string

(slashy_string) @string.regexp

(escape_sequence) @string.escape

(number) @number

(boolean) @boolean

(null) @constant.builtin

[
  (operator)
  "->"
] @operator

(annotation) @attribute

[
  ","
  ";"
  ":"
  "."
  "?."
  "*."
  ".&"
  ".@"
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

((identifier) @variable.builtin
  (#eq? @variable.builtin "it"))

(primitive_type) @type.builtin

(keyword) @keyword

(keyword
  [
    "this"
    "super"
  ]) @variable.builtin

(keyword
  "def") @keyword.function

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
    "throws"
  ]) @keyword.exception

(keyword
  [
    "import"
    "package"
  ]) @keyword.import

(keyword
  [
    "class"
    "enum"
    "interface"
    "record"
    "trait"
  ]) @keyword.type

(keyword
  [
    "as"
    "in"
    "instanceof"
    "new"
  ]) @keyword.operator

(keyword
  [
    "abstract"
    "final"
    "private"
    "protected"
    "public"
    "sealed"
    "static"
    "synchronized"
    "transient"
    "volatile"
  ]) @keyword.modifier

; A command call of a script, such as println "hi", id 'java' or
; dependencies { ... }: a name with an argument after it and no
; parentheses. A name in capitals is a type, as in
; implements Serializable {. This pattern and the next one have no parent
; node, because a parent node makes them slow to compile.
((identifier) @function.call
  .
  [
    (string)
    (gstring)
    (number)
    (closure)
  ]
  (#not-match? @function.call "^[A-Z]"))

; A command call with a named argument, as in apply plugin: 'java'.
; The second node is an identifier. A pattern that names it is slow to
; compile, so the predicates leave out the other nodes.
((identifier) @function.call
  .
  (_) @property
  .
  ":"
  (#not-match? @function.call "^[A-Z]")
  (#match? @property "^[\\p{L}_$][\\p{L}\\p{N}_$]*$")
  (#not-any-of? @property
    "abstract" "as" "assert" "break" "case" "catch" "class" "const" "continue"
    "def" "default" "do" "else" "enum" "extends" "false" "final" "finally"
    "for" "goto" "if" "implements" "import" "in" "instanceof" "interface"
    "native" "new" "null" "package" "permits" "private" "protected" "public"
    "record" "return" "sealed" "static" "strictfp" "super" "switch"
    "synchronized" "this" "threadsafe" "throw" "throws" "trait" "transient"
    "true" "try" "var" "volatile" "while" "yields"))

; The calls, the methods and the properties.
(call
  name: (identifier) @function.call)

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.method.call))

; The key of a map or a named argument, as in [a: 1] or f(name: 'x').
(array
  (_
    .
    (identifier) @property
    .
    ":"))

(list
  (_
    .
    (identifier) @property
    .
    ":"))

(call
  (_
    .
    (identifier) @property
    .
    ":"))

; The parameters of a closure, before ->, as in { k, v -> ... }.
(closure
  (_
    .
    (identifier) @variable.parameter
    .
    "->"))

(closure
  (_
    .
    (identifier) @variable.parameter .)
  (_
    .
    (identifier)
    .
    "->"))

; A method that a class declares, as in void run() { or def run() {.
((call
  name: (identifier) @function.method)
  .
  (closure))

; The name of a type that a declaration makes, as in class Point.
((keyword
  [
    "class"
    "enum"
    "interface"
    "record"
    "trait"
  ])
  .
  (identifier) @type)

; The name of a package, and the first name of an import. A pattern with
; one keyword is slow to compile here, so the pattern names two.
((keyword
  [
    "import"
    "package"
  ])
  .
  (identifier) @module)
