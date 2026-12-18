; The highlights of the small Objective-C grammar. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration and of a message send from the order of the items. A node
; keyword holds an anonymous node with the name of the keyword, so a pattern
; such as (keyword "@interface") finds one keyword. When two patterns
; capture one node, the last one counts, so a pattern for a place comes
; after the pattern for the node.

(comment) @comment

(string) @string

(system_lib_string) @string

(escape_sequence) @string.escape

(char) @character

(number) @number

(operator) @operator

[
  (preproc_directive)
  "@"
] @keyword.directive

[
  ","
  ";"
  ":"
  "."
  "->"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

[
  "@("
  "@["
  "@{"
] @punctuation.special

(identifier) @variable

; A name in capitals with no lower case letter is a constant or a macro.
((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

; A name that starts with a capital letter and holds a lower case letter is
; a type, such as NSString.
((identifier) @type
  (#match? @type "^[A-Z][A-Za-z0-9_]*[a-z][A-Za-z0-9_]*$"))

((identifier) @type.builtin
  (#any-of? @type.builtin
    "BOOL" "Class" "IMP" "SEL" "id" "instancetype" "NSInteger" "NSUInteger"
    "CGFloat" "size_t" "int8_t" "int16_t" "int32_t" "int64_t" "uint8_t"
    "uint16_t" "uint32_t" "uint64_t" "intptr_t" "uintptr_t"))

((identifier) @variable.builtin
  (#any-of? @variable.builtin "self" "super" "_cmd"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "nil" "Nil" "NULL"))

((identifier) @boolean
  (#any-of? @boolean "YES" "NO" "true" "false"))

; The qualifiers of a parameter and the attributes of a property.
((identifier) @keyword.modifier
  (#any-of? @keyword.modifier
    "nonatomic" "atomic" "strong" "weak" "copy" "assign" "retain"
    "readonly" "readwrite" "nullable" "nonnull" "null_unspecified"
    "_Nullable" "_Nonnull" "getter" "setter" "in" "out" "inout" "bycopy"
    "byref" "oneway"))

(primitive_type) @type.builtin

(keyword) @keyword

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
    "goto"
  ]) @keyword.repeat

(keyword
  [
    "@try"
    "@catch"
    "@finally"
    "@throw"
  ]) @keyword.exception

(keyword
  [
    "enum"
    "struct"
    "typedef"
    "union"
    "@class"
    "@interface"
    "@implementation"
    "@protocol"
    "@end"
  ]) @keyword.type

(keyword
  [
    "const"
    "extern"
    "inline"
    "register"
    "restrict"
    "static"
    "volatile"
    "__autoreleasing"
    "__block"
    "__strong"
    "__unsafe_unretained"
    "__weak"
    "@optional"
    "@package"
    "@private"
    "@protected"
    "@public"
    "@required"
  ]) @keyword.modifier

(keyword
  [
    "sizeof"
    "@encode"
    "@selector"
  ]) @keyword.operator

(keyword
  "@import") @keyword.import

(preproc_include
  (preproc_directive) @keyword.import)

; A boxed literal, as in @42 or @YES.
(boxed
  (identifier) @constant)

; The calls and the members.
(call
  name: (identifier) @function.call)

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.method.call))

; A message send: the second item of a group in brackets is the selector, as
; in [obj release], and a name with : after it is a part of a selector, as
; in [obj setX:1 y:2].
(array
  (element
    .
    (_)
    .
    (identifier) @function.method.call .))

(array
  (element
    (identifier) @function.method.call
    .
    ":"))

; A method that a class declares, as in - (void)setX:(int)x y:(int)y; or
; + (id)shared;.
(translation_unit
  (operator) @operator
  .
  (list)
  .
  (identifier) @function.method
  (#any-of? @operator "-" "+"))

(translation_unit
  (identifier) @function.method
  .
  ":")

; A selector, as in @selector(setX:y:).
((keyword
  "@selector")
  .
  (list
    (element
      (identifier) @function.method.call)))

; The name of a class or a protocol that a declaration makes or names, as
; in @interface Point : NSObject.
((keyword
  [
    "@class"
    "@interface"
    "@implementation"
    "@protocol"
    "@compatibility_alias"
  ])
  .
  (identifier) @type)

((keyword
  [
    "enum"
    "struct"
    "union"
  ])
  .
  (identifier) @type)

; A macro that #define makes.
((preproc_directive) @keyword.directive
  .
  [
    (identifier) @constant.macro
    (call
      name: (identifier) @function.macro)
  ]
  (#match? @keyword.directive "^#[ \t]*define$"))
