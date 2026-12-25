; The highlights of the small Razor grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads C# as a list of items, so the patterns find the parts of
; a declaration from the order of the items. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the pattern
; for the node.

(comment) @comment

(escape) @string.escape

"@" @punctuation.special

"@:" @punctuation.special

(directive_attribute
  [
    "\""
    "'"
  ] @string)

(attribute_name) @attribute

(string) @string

(escape_sequence) @string.escape

(interpolation) @embedded

(char) @character

(number) @number

(boolean) @boolean

(null) @constant.builtin

(preprocessor) @preproc

[
  (operator)
  "<"
] @operator

[
  ","
  ";"
  ":"
  "."
  "?."
  "!."
  "->"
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

; The braces that start and end the code of @{ ... }.
(code_block
  "{" @punctuation.special)

(code_block
  "}" @punctuation.special)

(identifier) @variable

(primitive_type) @type.builtin

(type) @type

(module) @module

(value) @string.special

(name) @variable

(section
  (name) @label)

(keyword) @keyword

((keyword) @keyword.conditional
  (#any-of? @keyword.conditional "if" "else" "switch" "case" "when" "default"))

((keyword) @keyword.repeat
  (#any-of? @keyword.repeat "for" "foreach" "while" "do" "break" "continue" "in"))

((keyword) @keyword.exception
  (#any-of? @keyword.exception "try" "catch" "finally" "throw"))

((keyword) @keyword.return
  (#any-of? @keyword.return "return" "yield"))

((keyword) @keyword.coroutine
  (#any-of? @keyword.coroutine "async" "await"))

((keyword) @keyword.modifier
  (#any-of? @keyword.modifier
    "abstract" "const" "extern" "internal" "override" "private" "protected"
    "public" "readonly" "sealed" "static" "unsafe" "virtual" "volatile"))

((keyword) @variable.builtin
  (#any-of? @variable.builtin "this" "base"))

(directive
  (keyword) @keyword.directive)

(directive
  (keyword) @keyword.import
  (#any-of? @keyword.import "using" "addTagHelper" "removeTagHelper"))

(call
  name: (identifier) @function.call)

(member) @variable.member

(member
  (identifier) @variable.member)

(member
  (call
    name: (identifier) @function.method.call))

; A call in an expression, as in @Html.Raw(x) or @RenderBody().
(expression
  (member) @function.method.call
  .
  (arguments))

(expression
  (identifier) @function.call
  .
  (arguments))

(generic_name
  (identifier) @type
  (#match? @type "^[A-Z]"))

; The words that are keywords only in some places.
(items
  (identifier) @keyword
  (#any-of? @keyword "get" "set" "init" "record" "partial" "required"))

; A type before a name, as in Order order.
(items
  (identifier) @type
  .
  (identifier)
  (#match? @type "^[A-Z]"))

(element
  (identifier) @type
  .
  (identifier)
  (#match? @type "^[A-Z]"))

; The type that a method returns, as in Task Run().
(items
  (identifier) @type
  .
  (call)
  (#match? @type "^[A-Z]"))

; The name after new or after the keyword of a type.
(items
  (keyword
    [
      "new"
      "class"
      "struct"
      "interface"
      "enum"
      "is"
      "as"
    ])
  .
  (identifier) @type)

(items
  (keyword
    "new")
  .
  (call
    name: (identifier) @type))

(element
  (keyword
    [
      "new"
      "class"
      "struct"
      "interface"
      "enum"
      "is"
      "as"
    ])
  .
  (identifier) @type)

(element
  (keyword
    "new")
  .
  (call
    name: (identifier) @type))

; An attribute of C#, as in [Parameter].
(array
  (element
    .
    (identifier) @attribute
    .)
  (#match? @attribute "^[A-Z]"))
