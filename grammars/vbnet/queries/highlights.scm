; The highlights of the small Visual Basic .NET grammar. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "Sub")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(directive) @keyword.directive

[
  (string)
  (interpolated_string)
] @string

(escape_sequence) @string.escape

(format) @string.special

(number) @number

(date) @string.special

(boolean) @boolean

(nothing) @constant.builtin

(operator) @operator

(line_continuation) @punctuation.special

[
  ","
  ":"
  "."
  "?."
  "!"
] @punctuation.delimiter

[
  "("
  ")"
  "{"
  "}"
] @punctuation.bracket

(interpolation
  [
    "{"
    "}"
  ] @punctuation.special)

(identifier) @variable

(keyword) @keyword

(keyword
  [
    "Sub"
    "Function"
    "Property"
    "Operator"
    "Delegate"
    "Event"
  ]) @keyword.function

(keyword
  [
    "Return"
    "Yield"
  ]) @keyword.return

(keyword
  [
    "If"
    "Then"
    "Else"
    "ElseIf"
    "EndIf"
    "Select"
    "Case"
  ]) @keyword.conditional

(keyword
  [
    "For"
    "Each"
    "Next"
    "Do"
    "Loop"
    "While"
    "Until"
    "Wend"
    "Continue"
  ]) @keyword.repeat

(keyword
  [
    "And"
    "AndAlso"
    "Or"
    "OrElse"
    "Not"
    "Xor"
    "Mod"
    "Is"
    "IsNot"
    "Like"
    "TypeOf"
    "AddressOf"
  ]) @keyword.operator

(keyword
  [
    "Try"
    "Catch"
    "Finally"
    "Throw"
  ]) @keyword.exception

(keyword
  "Imports") @keyword.import

(keyword
  [
    "Async"
    "Await"
  ]) @keyword.coroutine

(keyword
  [
    "Class"
    "Structure"
    "Module"
    "Interface"
    "Enum"
    "Namespace"
  ]) @keyword.type

(keyword
  [
    "Public"
    "Private"
    "Protected"
    "Friend"
    "Shared"
    "Static"
    "Const"
    "ReadOnly"
    "WriteOnly"
    "Overrides"
    "Overridable"
    "Overloads"
    "MustOverride"
    "MustInherit"
    "NotInheritable"
    "NotOverridable"
    "Shadows"
    "Partial"
    "Optional"
    "ByVal"
    "ByRef"
    "ParamArray"
    "WithEvents"
    "Default"
    "Widening"
    "Narrowing"
    "Iterator"
  ]) @keyword.modifier

(keyword
  [
    "Boolean"
    "Byte"
    "Char"
    "Date"
    "Decimal"
    "Double"
    "Integer"
    "Long"
    "Object"
    "SByte"
    "Short"
    "Single"
    "String"
    "UInteger"
    "ULong"
    "UShort"
    "Variant"
  ]) @type.builtin

(keyword
  [
    "CBool"
    "CByte"
    "CChar"
    "CDate"
    "CDbl"
    "CDec"
    "CInt"
    "CLng"
    "CObj"
    "CSByte"
    "CShort"
    "CSng"
    "CStr"
    "CType"
    "CUInt"
    "CULng"
    "CUShort"
    "DirectCast"
    "TryCast"
    "GetType"
    "NameOf"
  ]) @function.builtin

(keyword
  [
    "Me"
    "MyBase"
    "MyClass"
  ]) @variable.builtin

(member
  (identifier) @variable.member)

(call
  name: (identifier) @function.call)

(member
  (call
    name: (identifier) @function.method.call))

; The name of a procedure, as in Sub Main() or Function Area() As Double.
((keyword
  [
    "Sub"
    "Function"
  ])
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

; The parameters of a procedure, as in Sub Add(ByVal x As Integer). A
; parameter is the name before As.
((keyword
  [
    "Sub"
    "Function"
  ])
  .
  (call
    (element
      (identifier) @variable.parameter
      .
      (keyword
        "As"))))

; The parameters of a constructor or of a lambda, as in Sub New(name As
; String) or Function(s) s.Length.
((keyword
  [
    "New"
    "Function"
    "Sub"
  ])
  .
  (list
    (element
      .
      (identifier) @variable.parameter)))

((keyword
  "Sub")
  .
  (keyword
    "New") @constructor)

; The name of a property.
((keyword
  "Property")
  .
  [
    (identifier) @property
    (call
      name: (identifier) @property)
  ])

; A type after As, Of, New, Inherits or Implements, and the name of a
; type in its declaration.
((keyword
  [
    "As"
    "Of"
    "New"
    "Inherits"
    "Implements"
    "Class"
    "Structure"
    "Interface"
    "Enum"
    "Module"
  ])
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

; A name of a namespace.
((keyword
  [
    "Imports"
    "Namespace"
  ])
  .
  (identifier) @module)
