; The highlights of the small Pascal grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "procedure") finds one keyword. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(directive) @keyword.directive

(string) @string

(number) @number

(boolean) @boolean

(nil) @constant.builtin

(operator) @operator

[
  ","
  ";"
  "."
  ":"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
] @punctuation.bracket

(identifier) @variable

(keyword) @keyword

(keyword
  [
    "procedure"
    "function"
    "constructor"
    "destructor"
    "operator"
    "property"
  ]) @keyword.function

(keyword
  [
    "if"
    "then"
    "else"
    "case"
  ]) @keyword.conditional

(keyword
  [
    "for"
    "to"
    "downto"
    "do"
    "while"
    "repeat"
    "until"
  ]) @keyword.repeat

(keyword
  [
    "and"
    "or"
    "not"
    "xor"
    "div"
    "mod"
    "shl"
    "shr"
    "in"
    "is"
    "as"
  ]) @keyword.operator

(keyword
  [
    "try"
    "except"
    "finally"
    "raise"
    "on"
  ]) @keyword.exception

(keyword
  [
    "uses"
    "unit"
    "program"
    "library"
  ]) @keyword.import

(keyword
  [
    "class"
    "record"
    "object"
    "interface"
    "dispinterface"
    "type"
  ]) @keyword.type

(keyword
  [
    "const"
    "var"
    "threadvar"
    "resourcestring"
    "out"
    "packed"
    "private"
    "protected"
    "public"
    "published"
    "strict"
    "virtual"
    "override"
    "abstract"
    "overload"
    "reintroduce"
    "static"
    "dynamic"
    "inline"
    "forward"
    "external"
    "cdecl"
    "stdcall"
    "absolute"
  ]) @keyword.modifier

(keyword
  "string") @type.builtin

(member
  (identifier) @variable.member)

(call
  name: (identifier) @function.call)

(member
  (call
    name: (identifier) @function.method.call))

; The routines of the unit System.
((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "Abs" "Assert" "Assigned" "Chr" "Copy" "Dec" "Delete" "Dispose" "Exit"
    "FillChar" "Free" "FreeAndNil" "High" "Inc" "Insert" "Length" "Low"
    "New" "Ord" "Pos" "Pred" "Read" "ReadLn" "Round" "SetLength" "SizeOf"
    "Str" "Succ" "Trunc" "Val" "Write" "WriteLn"))

((identifier) @function.builtin
  (#any-of? @function.builtin "Exit" "WriteLn" "ReadLn" "Halt" "Break" "Continue"))

((identifier) @variable.builtin
  (#any-of? @variable.builtin "Self" "Result"))

; The type after a colon, as in x: Integer or function F: string.
(type_annotation
  type: (identifier) @type)

(type_annotation
  type: (keyword
    "string") @type.builtin)

; The name of a routine, as in procedure Run(x: Integer), function Area:
; Double or procedure TShape.Draw.
((keyword
  [
    "procedure"
    "function"
    "constructor"
    "destructor"
    "operator"
  ])
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

((keyword
  [
    "procedure"
    "function"
    "constructor"
    "destructor"
  ])
  .
  (identifier) @type
  .
  (member
    [
      (call
        name: (identifier) @function.method)
      (identifier) @function.method
    ]))

; The parameters of a routine. A parameter is a name in front of a colon
; or a comma, as in (const A, B: Integer).
((keyword
  [
    "procedure"
    "function"
    "constructor"
    "destructor"
    "operator"
  ])
  .
  (call
    (element
      (identifier) @variable.parameter)))

((keyword
  [
    "procedure"
    "function"
    "constructor"
    "destructor"
  ])
  .
  (identifier)
  .
  (member
    (call
      (element
        (identifier) @variable.parameter))))

; The name of a property.
((keyword
  "property")
  .
  [
    (identifier) @property
    (call
      name: (identifier) @property)
  ])

; A type in its declaration, as in TShape = class or TPoint = record, and
; the parent of a class, as in class(TObject).
(source_file
  (identifier) @type
  .
  (operator) @_op
  .
  (keyword
    [
      "class"
      "record"
      "object"
      "interface"
      "packed"
      "array"
      "set"
    ])
  (#eq? @_op "="))

((keyword
  [
    "class"
    "interface"
  ])
  .
  (list
    (element
      (identifier) @type)))

((keyword
  "of")
  .
  (identifier) @type)

; The name after uses, unit or program.
((keyword
  [
    "uses"
    "unit"
    "program"
    "library"
  ])
  .
  (identifier) @module)
