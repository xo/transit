; The highlights of the small Bicep grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of the
; code from the order of the items. A node keyword holds an anonymous node
; with the name of the keyword, so a pattern such as (keyword "for") finds
; one keyword. When two patterns capture one node, the last one counts, so a
; pattern for a place comes after the pattern for the node.

(comment) @comment

(directive) @keyword.directive

(string) @string

(escape_sequence) @string.escape

(interpolation
  [
    "${"
    "}"
  ] @punctuation.special)

(number) @number

[
  (true)
  (false)
] @boolean

(null) @constant.builtin

[
  (operator)
  "="
  "=>"
  "?"
  "*"
] @operator

[
  ":"
  ","
  "."
  ".?"
  "::"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
] @punctuation.bracket

(object
  [
    "{"
    "}"
  ] @punctuation.bracket)

(identifier) @variable

; The type after the name of a parameter or of an output.
((declaration
  (keyword
    [
      "output"
      "param"
    ]))
  .
  (identifier) @type)

; The types of Bicep.
((identifier) @type.builtin
  (#any-of? @type.builtin
    "any" "array" "bool" "int" "object" "string"))

; The namespaces of the functions of Bicep, as in az.resourceGroup().
((identifier) @module.builtin
  (#any-of? @module.builtin "az" "sys"))

(keyword) @keyword

(keyword
  [
    "metadata"
    "module"
    "output"
    "param"
    "resource"
    "targetScope"
    "var"
  ]) @keyword.storage

(keyword
  "type") @keyword.type

(keyword
  "func") @keyword.function

(keyword
  "assert") @keyword.exception

(keyword
  [
    "as"
    "extends"
    "extension"
    "from"
    "import"
    "provider"
    "using"
    "with"
  ]) @keyword.import

(keyword
  "if") @keyword.conditional

(keyword
  [
    "for"
    "in"
  ]) @keyword.repeat

(keyword
  "existing") @keyword.modifier

(call
  name: (identifier) @function.call)

(selector
  (identifier) @variable.member)

(selector
  (call
    name: (identifier) @function.method.call))

; A decorator, as in @description('text') or @sys.secure().
(decorator
  "@" @attribute)

(decorator
  (identifier) @attribute)

(decorator
  (call
    name: (identifier) @attribute))

(namespace) @module.builtin

; The name of a declaration, as in param location string.
(declaration
  name: (identifier) @variable)

(declaration
  (keyword
    "param")
  name: (identifier) @variable.parameter)

(declaration
  (keyword
    "type")
  name: (identifier) @type.definition)

; A function and its parameters, as in func f(a string) string => a.
(declaration
  name: (call
    name: (identifier) @function))

(declaration
  name: (call
    (element
      .
      (identifier) @variable.parameter)))

; The type of a resource and the path of a module, a file or an extension.
((declaration
  (keyword
    [
      "module"
      "resource"
    ]))
  .
  (string) @string.special.path)

(import
  path: (string) @string.special.path)

((keyword
  "from")
  .
  (string) @string.special.path)

; A name after the keyword as, as in import * as shared from 'x.bicep'.
((keyword
  "as")
  .
  (identifier) @module)

; The parameters of a lambda, as in x => x.id or (a, b) => a.
((identifier) @variable.parameter
  .
  "=>")

((list
  (element
    .
    (identifier) @variable.parameter
    .))
  .
  "=>")

; A property of an object, as in { name: 1 } or { 'my-name': 2 }.
([
  (identifier)
  (keyword)
  (string)
] @property
  .
  ":")

; The name after in is the list of a loop, as in for x in list: { ... }.
((keyword
  "in")
  .
  (identifier) @variable
  .
  ":")

; The name or the string between ? and : is not a property.
("?"
  .
  (identifier) @variable
  .
  ":")

("?"
  .
  (string) @string
  .
  ":")
 