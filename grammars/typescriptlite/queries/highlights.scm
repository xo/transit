; The highlights of the small TypeScript grammar. xo wrote this file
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

; A name in capitals is a class or a type, and a name in capitals with no
; lower case letter is a constant.
((identifier) @type
  (#match? @type "^#?[A-Z]"))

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

; The names of the types of TypeScript.
((identifier) @type.builtin
  (#any-of? @type.builtin "any" "bigint" "boolean" "never" "number" "object" "string" "symbol" "unknown"))

; A word that is a keyword only in some places, such as of in
; for (const x of list) or type in type A = B, is a keyword when a name, a
; keyword, a call, a group or a string comes after it.
((_) @keyword
  .
  [
    (identifier)
    (keyword)
    (call)
    (list)
    (array)
    (string)
    (object)
  ]
  (#any-of? @keyword "abstract" "as" "asserts" "async" "declare" "from" "get" "infer" "is" "keyof" "module" "namespace" "of" "override" "readonly" "satisfies" "set" "type" "unique"))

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

; A function or a method that the text declares, as in function f() {},
; function f<T>() {}, the method m() {} of a class and the method m(): T of
; a class or an interface.
((_
  name: (identifier) @function.method)
  .
  [
    (object)
    ":"
  ])

((_
  "function")
  .
  (call
    name: (identifier) @function))

((_
  "function")
  .
  (identifier) @function)

; The key of an object, as in {name: 'x'}, and a member of an interface or
; of a type, as in {name: string; age?: number}. Each pattern names the node
; or the token before the name. The inner _ is an element. A pattern that
; names the element is slow to compile, and _ does not find ERROR.
(_
  (_
    .
    (identifier) @property
    .
    ":"))

(ERROR
  (_
    .
    (identifier) @property
    .
    ":"))

(_
  (_
    .
    (identifier) @property
    .
    (operator)
    .
    ":"))

(ERROR
  (_
    .
    (identifier) @property
    .
    (operator)
    .
    ":"))

(";"
  .
  (identifier) @property
  .
  ":")

(";"
  .
  (identifier) @property
  .
  (operator)
  .
  ":")

; A member with a modifier, as in private x: number.
((keyword
  [
    "private"
    "protected"
    "public"
    "static"
  ])
  .
  (identifier) @property
  .
  ":")

; A parameter with a type, as in (x: number) and f(x?: number).
(list
  (_
    .
    (identifier) @variable.parameter
    .
    ":"))

(list
  (_
    .
    (identifier) @variable.parameter
    .
    (operator)
    .
    ":"))

(call
  (_
    .
    (identifier) @variable.parameter
    .
    ":"))

(call
  (_
    .
    (identifier) @variable.parameter
    .
    (operator)
    .
    ":"))

; The name of a class, an interface, an enum or a type alias.
((keyword
  [
    "class"
    "extends"
    "implements"
  ])
  .
  (identifier) @type)

((keyword
  [
    "interface"
    "enum"
  ])
  .
  (identifier) @type.definition)

; The pattern takes a call too, because a pattern of two names alone takes
; seconds to compile.
((_) @keyword
  .
  [
    (identifier)
    (call)
  ] @type.definition
  (#eq? @keyword "type"))

; A member of an enum.
((_
  "enum")
  .
  (identifier)
  .
  (object
    (_
      .
      (identifier) @constant)))

; JSX.
(tag_name) @tag

(attribute_name) @tag.attribute

[
  "<"
  ">"
  "/>"
  "</"
] @tag.delimiter
