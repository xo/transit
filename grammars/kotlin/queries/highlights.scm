; The highlights of the small Kotlin grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "fun") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

; A KDoc comment, but not /**/.
((comment) @comment.documentation
  (#match? @comment.documentation "^/[*][*][^*/]"))

(shebang) @keyword.directive

(string) @string

(escape_sequence) @string.escape

(template_variable) @variable

(interpolation
  [
    "${"
    "}"
  ] @punctuation.special)

(character) @character

(number) @number

[
  (true)
  (false)
] @boolean

(null) @constant.builtin

(operator) @operator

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
  "{"
  "}"
] @punctuation.bracket

(identifier) @variable

; A name that starts with a capital is a type. A name in capitals is a
; constant.
((identifier) @type
  (#match? @type "^[A-Z]"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

((identifier) @type.builtin
  (#any-of? @type.builtin
    "Any" "Array" "Boolean" "Byte" "Char" "Double" "Float" "Int" "Long"
    "Nothing" "Short" "String" "UByte" "UInt" "ULong" "UShort" "Unit"))

((identifier) @variable.builtin
  (#eq? @variable.builtin "it"))

; The soft keywords and the modifiers that a program seldom uses as names.
((identifier) @keyword
  (#any-of? @keyword "by" "constructor" "get" "init" "set" "where"))

((identifier) @keyword.modifier
  (#any-of? @keyword.modifier
    "abstract" "actual" "companion" "const" "crossinline" "expect"
    "external" "final" "infix" "inline" "inner" "internal" "lateinit"
    "noinline" "open" "operator" "out" "override" "private" "protected"
    "public" "reified" "sealed" "suspend" "tailrec" "vararg"))

; A modifier of a class that a program also uses as a name, as in data
; class or enum class.
(source_file
  (identifier) @keyword.modifier
  .
  (keyword
    "class")
  (#any-of? @keyword.modifier "annotation" "data" "enum" "value"))

(element
  (identifier) @keyword.modifier
  .
  (keyword
    "class")
  (#any-of? @keyword.modifier "annotation" "data" "enum" "value"))

(keyword) @keyword

(keyword
  "fun") @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "else"
    "if"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "do"
    "for"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "import"
    "package"
  ]) @keyword.import

(keyword
  [
    "catch"
    "finally"
    "throw"
    "try"
  ]) @keyword.exception

(keyword
  [
    "class"
    "interface"
    "object"
    "typealias"
  ]) @keyword.type

(keyword
  [
    "as"
    "in"
    "is"
  ]) @keyword.operator

(keyword
  [
    "super"
    "this"
  ]) @variable.builtin

(annotation) @attribute

(label) @label

(label_definition
  name: (identifier) @label)

(label_definition
  "@" @label)

(call
  name: (identifier) @function.call)

(member
  (identifier) @variable.member)

(member
  (call
    name: (identifier) @function.method.call))

; A call with only a lambda, as in list.forEach { ... }.
((member
  (identifier) @function.method.call)
  .
  (block))

; The name of a package, and the names of an import.
((keyword
  "package")
  .
  (identifier) @module)

((keyword
  "import")
  .
  (identifier) @module)

; The name of a class with a primary constructor, as in class Point(...).
((keyword
  [
    "class"
    "object"
  ])
  .
  (call
    name: (identifier) @type))

; The name of a function, as in fun f(), fun <T> f() or fun T.f().
((keyword
  "fun")
  .
  (call
    name: (identifier) @function))

((keyword
  "fun")
  .
  (operator)
  .
  (identifier) @type.parameter)

((keyword
  "fun")
  .
  (identifier)
  .
  (member
    (call
      name: (identifier) @function)))

; The name of a generic extension function, as in
; fun <T> List<T>.f(): T. A call after a dot is a declaration when a :
; comes after it.
((member
  (call
    name: (identifier) @function))
  .
  ":")

; The parameters of a function: the first name of a part between two
; commas, before a :.
((keyword
  "fun")
  .
  (call
    (element
      .
      (identifier) @variable.parameter
      .
      ":")))

((keyword
  "fun")
  .
  (identifier)
  .
  (member
    (call
      (element
        .
        (identifier) @variable.parameter
        .
        ":"))))

; The parameters of a lambda, as in { a, b -> a + b }.
(block
  (element
    .
    (identifier) @variable.parameter
    .
    (operator) @_arrow)
  (#eq? @_arrow "->"))
