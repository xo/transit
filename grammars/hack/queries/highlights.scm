; The highlights of the small Hack grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "function") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

(hash_bang_line) @keyword.directive

(hack_tag) @tag

[
  (string)
  (heredoc_start)
  (heredoc_body)
  (heredoc_end)
] @string

(regex) @string.regexp

(escape_sequence) @string.escape

(number) @number

[
  (true)
  (false)
] @boolean

(null) @constant.builtin

(enum_label) @constant

(operator) @operator

[
  ","
  ";"
  ":"
  "\\"
  "->"
  "?->"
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

(attribute
  [
    "<<"
    ">>"
  ] @punctuation.bracket)

(interpolation
  [
    "{"
    "{$"
    "}"
  ] @punctuation.special)

(variable) @variable

((variable) @variable.builtin
  (#any-of? @variable.builtin "$this" "$$"))

; A name that starts with a capital letter is most often a class.
((name) @type
  (#match? @type "^_?[A-Z]"))

; A name in capitals is a constant.
((name) @constant
  (#match? @constant "^_?[A-Z][A-Z0-9_]+$"))

((name) @constant.builtin
  (#match? @constant.builtin "^__[A-Z][A-Z0-9_]+__$"))

((name) @type.builtin
  (#any-of? @type.builtin
    "arraykey" "bool" "classname" "darray" "dict" "dynamic" "float" "int"
    "keyset" "mixed" "nonnull" "noreturn" "nothing" "num" "parent"
    "resource" "self" "shape" "string" "this" "tuple" "typename" "varray"
    "vec" "vec_or_dict" "void"))

(keyword) @keyword

(keyword
  "function") @keyword.function

(keyword
  [
    "return"
    "yield"
  ]) @keyword.return

(keyword
  [
    "async"
    "await"
    "concurrent"
  ]) @keyword.coroutine

(keyword
  [
    "case"
    "default"
    "else"
    "elseif"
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
    "try"
  ]) @keyword.exception

(keyword
  [
    "include"
    "include_once"
    "namespace"
    "require"
    "require_once"
    "use"
  ]) @keyword.import

(keyword
  [
    "class"
    "enum"
    "interface"
    "newtype"
    "trait"
    "type"
  ]) @keyword.type

(keyword
  [
    "as"
    "instanceof"
    "is"
    "new"
  ]) @keyword.operator

(keyword
  [
    "abstract"
    "const"
    "final"
    "inout"
    "internal"
    "private"
    "protected"
    "public"
    "readonly"
    "static"
    "xhp"
  ]) @keyword.modifier

(keyword
  [
    "exit"
    "isset"
    "list"
    "unset"
  ]) @function.builtin

(call
  name: (name) @function.call)

((call
  name: (name) @function.builtin)
  (#any-of? @function.builtin
    "invariant" "invariant_violation" "nameof" "shape" "tuple"))

(member
  (name) @property)

(member
  (variable) @property)

((member
  (name) @constant)
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

(member
  (call
    name: (name) @function.method.call))

(member
  "::"
  (name) @keyword
  (#eq? @keyword "class"))

; The name of a namespace, as in namespace App.
((keyword
  "namespace")
  .
  (name) @module)

; The name of a class after new, extends, implements, class, interface,
; trait, enum, type and newtype.
((keyword
  [
    "class"
    "enum"
    "extends"
    "implements"
    "interface"
    "newtype"
    "trait"
    "type"
  ])
  .
  (name) @type)

((keyword
  "new")
  .
  [
    (name) @constructor
    (call
      name: (name) @constructor)
  ])

; The name of a function, as in function f() or function f<T>().
((keyword
  "function")
  .
  [
    (call
      name: (name) @function)
    (name) @function
  ])

; A part of a namespace, as in Vec\map or HH\Lib\Str.
((name) @module
  .
  "\\")

; The parameters of a function, as in (int $a, vec<int> $b). A name right
; before a variable is a type.
[
  (call
    (element
      (name)
      .
      (variable) @variable.parameter))
  (list
    (element
      (name)
      .
      (variable) @variable.parameter))
  (call
    (element
      (name)
      .
      (operator
        ">")
      .
      (variable) @variable.parameter))
  (list
    (element
      (name)
      .
      (operator
        ">")
      .
      (variable) @variable.parameter))
]

; A part of a namespace, as in Vec\map or HH\Lib\Str.
((name) @module
  .
  "\\")

; The parameters of a lambda, as in $x ==> $x + 1 or ($x, $y) ==> 1.
(element
  (variable) @variable.parameter
  .
  (operator
    "==>"))

(element
  (list
    (element
      (variable) @variable.parameter))
  .
  (operator
    "==>"))

; The declarations of a class of XHP, as in attribute string name; and
; category %flow;.
(object
  (element
    (name) @keyword
    .
    [
      (name)
      (keyword)
      (list)
      ":"
      (operator
        "%")
    ]
    (#any-of? @keyword "attribute" "category" "children")))

; The name of a module, as in module app.users; or new module app.users {}.
(source_file
  (name) @keyword.import
  .
  (name)
  (#eq? @keyword.import "module"))

; The name of an attribute, as in <<__Memoize>>.
(attribute
  (name) @attribute)

; An attribute after @, as in ?int $x @required or @lateinit.
((operator
  "@")
  .
  (name) @attribute)

; An element of XHP.
(xhp_element
  [
    "<"
    "</"
    ">"
    "/>"
  ] @tag.delimiter)

(xhp_name) @tag

(xhp_attribute_name) @tag.attribute

(xhp_attribute
  "=" @operator)

(xhp_text) @none

; A variable in a string.
(string
  (variable) @variable)

; The name after {$ in a string.
(interpolation
  "{$"
  (element
    .
    (name) @variable))

((interpolation
  "{$"
  (element
    .
    (name) @variable.builtin))
  (#eq? @variable.builtin "this"))
