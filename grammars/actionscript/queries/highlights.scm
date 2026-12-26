; The highlights of the small ActionScript grammar. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt.
;
; A text of the grammar is a list of items, so the patterns find the parts
; of a declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "class") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

; A comment of ASDoc, as in /** Returns the name. */.
((comment) @comment.documentation
  (#match? @comment.documentation "^/[*][*]"))

(string) @string

(escape_sequence) @string.escape

(regex) @string.regexp

(number) @number

(boolean) @boolean

(null) @constant.builtin

[
  (operator)
  "..."
] @operator

(member
  "*" @operator)

(attribute) @attribute

[
  ","
  ";"
  ":"
  "::"
  "."
  ".."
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

; By the conventions of ActionScript, a name that starts with a capital
; letter names a type, and a name in capitals names a constant.
((identifier) @type
  (#match? @type "^[A-Z]"))

((identifier) @constant
  (#match? @constant "^_*[A-Z][A-Z0-9_]+$"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "undefined" "NaN" "Infinity"))

((identifier) @type.builtin
  (#any-of? @type.builtin "Array" "Boolean" "Class" "Date" "Error" "Function" "Number" "Object" "RegExp" "String" "Vector" "XML" "XMLList" "int" "uint"))

(keyword) @keyword

(keyword
  [
    "this"
    "super"
  ]) @variable.builtin

(keyword
  "void") @type.builtin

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
    "each"
    "while"
    "do"
    "break"
    "continue"
  ]) @keyword.repeat

(keyword
  "return") @keyword.return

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
    "package"
    "use"
  ]) @keyword.import

(keyword
  "function") @keyword.function

(keyword
  [
    "class"
    "interface"
    "extends"
    "implements"
    "namespace"
  ]) @keyword.type

(keyword
  [
    "as"
    "delete"
    "in"
    "instanceof"
    "is"
    "new"
    "typeof"
  ]) @keyword.operator

(keyword
  [
    "const"
    "var"
  ]) @keyword.storage

(keyword
  [
    "dynamic"
    "final"
    "internal"
    "native"
    "override"
    "private"
    "protected"
    "public"
    "static"
  ]) @keyword.modifier

(call
  name: (identifier) @function.call)

; A call of a name in capitals, as in new Point() or Sprite(target), makes
; an object or casts one.
(call
  name: (identifier) @constructor
  (#match? @constructor "^[A-Z]"))

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin "decodeURI" "decodeURIComponent" "encodeURI" "encodeURIComponent" "escape" "getDefinitionByName" "getQualifiedClassName" "isFinite" "isNaN" "parseFloat" "parseInt" "trace" "unescape"))

(member
  (identifier) @property)

((member
  (identifier) @type)
  (#match? @type "^[A-Z]"))

((member
  (identifier) @constant)
  (#match? @constant "^_*[A-Z][A-Z0-9_]+$"))

(member
  (call
    name: (identifier) @function.method.call))

; The key of an object, as in {name: "x"}.
(object
  (_
    .
    [
      (identifier)
      (string)
    ] @property
    .
    ":"))

; A parameter with a type, as in (x:Number), and the rest parameter, as in
; (...args).
(list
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
    ":"))

(_
  (_
    .
    "..."
    .
    (identifier) @variable.parameter))

(ERROR
  (_
    .
    "..."
    .
    (identifier) @variable.parameter))

; The name of a function, as in function run():void or
; function get name():String. A pattern with the one keyword function takes
; 300 ms to compile, so the list of keywords holds override too.
((keyword
  [
    "function"
    "override"
  ])
  .
  (call
    name: (identifier) @function))

((keyword
  [
    "function"
    "override"
  ])
  .
  (identifier) @keyword.function
  .
  (call
    name: (identifier) @function)
  (#any-of? @keyword.function "get" "set"))

; The name of a class or an interface.
((keyword
  [
    "class"
    "interface"
  ])
  .
  (identifier) @type)

; The name of a package, as in package com.example or
; import flash.display.Sprite.
((keyword
  [
    "import"
    "package"
  ])
  .
  (identifier) @module)

((keyword
  [
    "import"
    "package"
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
  ])
  .
  (identifier)
  .
  (member)
  .
  (member
    (identifier) @module)
  (#match? @module "^[a-z]"))

((keyword
  [
    "import"
    "package"
  ])
  .
  (identifier)
  .
  (member)
  .
  (member)
  .
  (member
    (identifier) @module)
  (#match? @module "^[a-z]"))

; A metadata tag, such as [Bindable] or [Embed(source="logo.png")].
(array
  .
  (element
    .
    [
      (identifier) @attribute
      (call
        name: (identifier) @attribute)
    ]
    .)
  .
  (#any-of? @attribute "ArrayElementType" "Bindable" "DefaultProperty" "Deprecated" "Embed" "Event" "Exclude" "Frame" "Inject" "Inspectable" "PostConstruct" "RemoteClass" "SWF" "SkinPart" "Style" "Test" "Transient"))
