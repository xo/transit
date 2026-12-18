; The highlights of the small C# grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "class") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

; A documentation comment, as in /// <summary> or /** ... */.
((comment) @comment.documentation
  (#match? @comment.documentation "^(///|/[*][*])"))

[
  (string)
  (verbatim_string)
  (interpolated_string)
  (raw_string)
] @string

(literal_suffix) @string.special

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

(interpolation
  [
    "{"
    "}"
  ] @punctuation.special)

(identifier) @variable

; By the conventions of C#, a name that starts with a capital letter names
; a type, a method, a property or a constant. Here it is a type, and the
; patterns below find the methods and the properties.
((identifier) @type
  (#match? @type "^@?[A-Z]"))

((identifier) @constant
  (#match? @constant "^@?[A-Z][A-Z0-9_]+$"))

(primitive_type) @type.builtin

(keyword) @keyword

(keyword
  [
    "var"
  ]) @type.builtin

(keyword
  [
    "this"
    "base"
  ]) @variable.builtin

(keyword
  [
    "return"
    "yield"
  ]) @keyword.return

(keyword
  [
    "case"
    "default"
    "else"
    "if"
    "switch"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "do"
    "for"
    "foreach"
    "goto"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "catch"
    "finally"
    "throw"
    "try"
  ]) @keyword.exception

(keyword
  [
    "async"
    "await"
  ]) @keyword.coroutine

(keyword
  [
    "class"
    "delegate"
    "enum"
    "event"
    "interface"
    "namespace"
    "record"
    "struct"
  ]) @keyword.type

(keyword
  [
    "using"
  ]) @keyword.import

(keyword
  [
    "abstract"
    "const"
    "extern"
    "internal"
    "override"
    "partial"
    "private"
    "protected"
    "public"
    "readonly"
    "required"
    "sealed"
    "static"
    "unsafe"
    "virtual"
    "volatile"
  ]) @keyword.modifier

(keyword
  [
    "and"
    "as"
    "is"
    "nameof"
    "new"
    "not"
    "or"
    "sizeof"
    "stackalloc"
    "typeof"
    "with"
  ]) @keyword.operator

(preproc_directive) @keyword.directive

(message) @comment

(call
  name: (identifier) @function.call)

(member
  (identifier) @property)

(member
  (element_access
    name: (identifier) @property))

(member
  (call
    name: (identifier) @function.method.call))

; The name of a namespace, as in namespace App.Models or using System.Linq.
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

; The name of a method that a declaration makes, as in void Run() or
; Task<int> RunAsync().
((primitive_type)
  .
  (call
    name: (identifier) @function.method))

[
  (compilation_unit
    (identifier)
    .
    (call
      name: (identifier) @function.method))
  (element
    (identifier)
    .
    (call
      name: (identifier) @function.method))
]

; A call with a parameter, as in Task<int> RunAsync(int count), is the
; declaration of a method.
(call
  name: (identifier) @function.method
  (element
    .
    [
      (primitive_type)
      (identifier)
      (array)
    ]
    .
    (identifier)
    .))

; The name of a type that a declaration makes, as in class Point or
; record Person(string Name).
((keyword
  [
    "class"
    "enum"
    "interface"
    "record"
    "struct"
  ])
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

; The type after new, as in new List() or new Point { X = 1 }.
((keyword
  "new")
  .
  (call
    name: (identifier) @type))

; The parameters of a method, as in (int count, string[] names). Two names
; in a row in a part of a call are a type and a parameter.
(call
  (element
    .
    [
      (primitive_type)
      (identifier)
      (array)
    ]
    .
    (identifier) @variable.parameter))

; The name of an attribute, as in [Serializable] or [Obsolete("old")].
(array
  (element
    .
    [
      (identifier) @attribute
      (call
        name: (identifier) @attribute)
    ])
  (#match? @attribute "^[A-Z]"))

(array
  (element
    .
    (identifier)
    .
    ":"
    .
    [
      (identifier) @attribute
      (call
        name: (identifier) @attribute)
    ]))

; The label after goto.
((keyword
  "goto")
  .
  (identifier) @label)
