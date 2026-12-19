; The highlights of the small VBA grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "Sub")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(directive) @keyword.directive

(string) @string

(number) @number

(date) @string.special

(file_number) @number

(boolean) @boolean

(constant) @constant.builtin

(operator) @operator

(line_continuation) @punctuation.special

[
  ","
  ":"
  ";"
  "."
  "!"
] @punctuation.delimiter

[
  "("
  ")"
] @punctuation.bracket

(identifier) @variable

(keyword) @keyword

(keyword
  [
    "Sub"
    "Function"
    "Property"
    "Event"
    "Declare"
  ]) @keyword.function

(keyword
  "Return") @keyword.return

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
  ]) @keyword.repeat

(keyword
  [
    "And"
    "Or"
    "Not"
    "Xor"
    "Eqv"
    "Imp"
    "Mod"
    "Is"
    "Like"
    "TypeOf"
  ]) @keyword.operator

(keyword
  [
    "Error"
    "Resume"
  ]) @keyword.exception

(keyword
  [
    "Type"
    "Enum"
    "Module"
  ]) @keyword.type

(keyword
  [
    "Public"
    "Private"
    "Friend"
    "Global"
    "Static"
    "Const"
    "Optional"
    "ByVal"
    "ByRef"
    "ParamArray"
    "WithEvents"
    "PtrSafe"
  ]) @keyword.modifier

(keyword
  [
    "Boolean"
    "Byte"
    "Currency"
    "Date"
    "Double"
    "Integer"
    "Long"
    "LongLong"
    "LongPtr"
    "Object"
    "Single"
    "String"
    "Variant"
    "Any"
  ]) @type.builtin

(keyword
  [
    "CBool"
    "CByte"
    "CCur"
    "CDate"
    "CDbl"
    "CDec"
    "CInt"
    "CLng"
    "CLngLng"
    "CLngPtr"
    "CSng"
    "CStr"
    "CVar"
    "CVErr"
  ]) @function.builtin

(keyword
  "Me") @variable.builtin

(member
  (identifier) @variable.member)

(call
  name: (identifier) @function.call)

(member
  (call
    name: (identifier) @function.method.call))

; The functions of the library of VBA.
((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "Abs" "Array" "Asc" "Chr" "Chr$" "CreateObject" "Date" "DateAdd"
    "DateDiff" "Dir" "Format" "IIf" "InStr" "InputBox" "Int" "IsArray"
    "IsEmpty" "IsNull" "IsNumeric" "Join" "LBound" "LCase" "Left" "Left$"
    "Len" "Mid" "Mid$" "MsgBox" "Now" "Replace" "Right" "Right$" "Round"
    "Split" "Str" "Trim" "UBound" "UCase" "Val"))

; A call of MsgBox with no parentheses, as in MsgBox "Done".
((identifier) @function.builtin
  (#eq? @function.builtin "MsgBox"))

((identifier) @variable.builtin
  (#eq? @variable.builtin "Debug"))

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

; The name of a property, as in Property Get Name() As String.
((keyword
  "Property")
  .
  (keyword)
  .
  [
    (identifier) @property
    (call
      name: (identifier) @property)
  ])

; A type after As or New, and the name of a type in its declaration.
((keyword
  [
    "As"
    "New"
    "Type"
    "Enum"
    "Implements"
  ])
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

; The label after GoTo, GoSub or Resume.
((keyword
  [
    "GoTo"
    "GoSub"
    "Resume"
  ])
  .
  (identifier) @label)
