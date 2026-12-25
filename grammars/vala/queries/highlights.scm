; The highlights of the small Vala grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "class") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

; A documentation comment, as in /** ... */.
((comment) @comment.documentation
  (#match? @comment.documentation "^/[*][*][^/]"))

(hash_bang_line) @keyword.directive

[
  (string)
  (verbatim_string)
  (template_string)
] @string

(regex) @string.regexp

(escape_sequence) @string.escape

(char) @character

(number) @number

(boolean) @boolean

(null) @constant.builtin

(operator) @operator

[
  "->"
  "?."
] @operator

[
  ","
  ";"
  ":"
  "::"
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

(variable) @variable

(interpolation
  [
    "$("
    ")"
  ] @punctuation.special)

(identifier) @variable

; By the conventions of Vala, a name that starts with a capital letter is a
; type or a namespace, and a name in capitals is a constant.
((identifier) @type
  (#match? @type "^@?[A-Z]"))

((identifier) @constant
  (#match? @constant "^@?[A-Z][A-Z0-9_]+$"))

(primitive_type) @type.builtin

(keyword) @keyword

(keyword
  "var") @type.builtin

(keyword
  [
    "base"
    "this"
  ]) @variable.builtin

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
    "foreach"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "catch"
    "finally"
    "throw"
    "throws"
    "try"
  ]) @keyword.exception

(keyword
  [
    "async"
    "yield"
  ]) @keyword.coroutine

(keyword
  [
    "class"
    "delegate"
    "enum"
    "errordomain"
    "interface"
    "namespace"
    "signal"
    "struct"
  ]) @keyword.type

(keyword
  "using") @keyword.import

(keyword
  [
    "abstract"
    "const"
    "dynamic"
    "extern"
    "inline"
    "internal"
    "out"
    "override"
    "owned"
    "params"
    "partial"
    "private"
    "protected"
    "public"
    "ref"
    "sealed"
    "static"
    "unowned"
    "virtual"
    "volatile"
    "weak"
  ]) @keyword.modifier

(keyword
  [
    "as"
    "delete"
    "in"
    "is"
    "new"
    "sizeof"
    "typeof"
  ]) @keyword.operator

(preproc_directive) @keyword.directive

(call
  name: (identifier) @function.call)

(member
  (identifier) @property)

((member
  (identifier) @type)
  (#match? @type "^@?[A-Z]"))

((member
  (identifier) @constant)
  (#match? @constant "^@?[A-Z][A-Z0-9_]+$"))

(member
  (call
    name: (identifier) @function.method.call))

; A call of a name that starts with a capital letter makes an object, as in
; new Gtk.Label ("x").
((call
  name: (identifier) @constructor)
  (#match? @constructor "^@?[A-Z]"))

; The name of a method that a declaration makes, as in void run () or
; Task run ().
((primitive_type)
  .
  (call
    name: (identifier) @function.method))

(source_file
  (identifier)
  .
  (call
    name: (identifier) @function.method))

(element
  (identifier)
  .
  (call
    name: (identifier) @function.method))

; The parameters of a method, as in (int count, string[] names). Two names
; in a row in a part of a call are a type and a parameter.
(call
  (element
    [
      (primitive_type)
      (identifier)
      (member)
      (array)
    ]
    .
    (identifier) @variable.parameter))

; A parameter after a generic type or a type that can be null, as in
; (List<int> items) or (string? name = null).
(call
  (element
    (operator
      [
        ">"
        "?"
      ])
    .
    (identifier) @variable.parameter
    .))

(call
  (element
    (operator
      [
        ">"
        "?"
      ])
    .
    (identifier) @variable.parameter
    .
    (operator
      "=")))

; An argument by name, as in Object (title: name). An anchor skips an
; anonymous node, so the patterns above read the colon as nothing.
(call
  (element
    .
    (identifier) @variable.parameter
    .
    ":"))

(call
  (element
    .
    (identifier)
    .
    ":"
    .
    (identifier) @variable))

(call
  (element
    .
    (identifier)
    .
    ":"
    .
    (identifier) @type)
  (#match? @type "^@?[A-Z]"))

; The name of a namespace, as in namespace App or using Gtk.
((keyword
  [
    "namespace"
    "using"
  ])
  .
  (identifier) @module)

((keyword
  [
    "namespace"
    "using"
  ])
  .
  (identifier)
  .
  (member
    (identifier) @module))

; The name of an attribute, as in [GtkTemplate (ui = "a.ui")].
((array
  (element
    .
    [
      (identifier) @attribute
      (call
        name: (identifier) @attribute)
    ]))
  (#match? @attribute "^[A-Z][A-Za-z]*[a-z]"))
