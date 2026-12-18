; The highlights of the small JavaScript grammar. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt.
;
; A text of the grammar is a list of items, so the patterns find the parts
; of a text from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "if")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(hash_bang_line) @comment

[
  (string)
  (template_string)
] @string

(escape_sequence) @string.escape

(regex) @string.regexp

(number) @number

[
  (true)
  (false)
] @boolean

(null) @constant.builtin

(operator) @operator

(decorator) @attribute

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

(template_substitution
  [
    "${"
    "}"
  ] @punctuation.special)

(identifier) @variable

; A name in capitals is a class, and a name in capitals with no lower case
; letter is a constant.
((identifier) @constructor
  (#match? @constructor "^#?[A-Z]"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "undefined" "NaN" "Infinity"))

((identifier) @variable.builtin
  (#any-of? @variable.builtin "arguments" "console" "document" "exports" "globalThis" "module" "require" "window"))

(keyword) @keyword

(keyword
  [
    "this"
    "super"
  ]) @variable.builtin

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
    "return"
    "yield"
  ]) @keyword.return

(keyword
  [
    "try"
    "catch"
    "finally"
    "throw"
  ]) @keyword.exception

(keyword
  [
    "import"
    "export"
  ]) @keyword.import

(keyword
  "function") @keyword.function

(keyword
  "await") @keyword.coroutine

(keyword
  [
    "delete"
    "in"
    "instanceof"
    "new"
    "typeof"
    "void"
  ]) @keyword.operator

(keyword
  [
    "const"
    "let"
    "var"
  ]) @keyword.storage

(keyword
  [
    "private"
    "protected"
    "public"
    "static"
  ]) @keyword.modifier

; A word that is a keyword only in some places, such as of in
; for (const x of list), is a keyword when a name, a keyword, a call, a
; group or a string comes after it.
((identifier) @keyword
  .
  [
    (identifier)
    (keyword)
    (call)
    (list)
    (string)
    (object)
  ]
  (#any-of? @keyword "as" "async" "from" "get" "of" "set"))

; The calls, the methods and the properties.
(call
  name: (identifier) @function.call)

; A call of a name in capitals, as in new Point(), makes an object.
(call
  name: (identifier) @constructor
  (#match? @constructor "^[A-Z]"))

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.method.call))

; A function or a method that the text declares, as in function f() {} and
; in the method m() {} of a class.
((call
  name: (identifier) @function.method)
  .
  (object))

((keyword
  "function")
  .
  (call
    name: (identifier) @function))

; The key of an object, as in {name: 'x'}.
(object
  (element
    .
    (identifier) @property
    .
    ":"))

; The name of a class, as in class A extends B {}.
((keyword
  [
    "class"
    "extends"
  ])
  .
  (identifier) @type)

; JSX.
(tag_name) @tag

(attribute_name) @tag.attribute

[
  "<"
  ">"
  "/>"
  "</"
] @tag.delimiter
