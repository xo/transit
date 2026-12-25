; The highlights of the small VBScript grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "Sub")
; finds one keyword. VBScript does not use the case of a name, so the
; patterns that compare a name use a regular expression with (?i). When two
; patterns capture one node, the last one counts, so a pattern for a place
; comes after the pattern for the node.

(comment) @comment

(string) @string

(number) @number

(date) @string.special

(boolean) @boolean

(constant) @constant.builtin

(operator) @operator

(line_continuation) @punctuation.special

[
  ","
  ":"
  "."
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
    "End Sub"
    "End Function"
    "End Property"
  ]) @keyword.function

(keyword
  [
    "Exit Sub"
    "Exit Function"
    "Exit Property"
  ]) @keyword.return

(keyword
  [
    "If"
    "Then"
    "Else"
    "ElseIf"
    "End If"
    "Select"
    "Case"
    "End Select"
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
    "WEnd"
    "Exit Do"
    "Exit For"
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
    "New"
  ]) @keyword.operator

(keyword
  [
    "Error"
    "Resume"
  ]) @keyword.exception

(keyword
  [
    "Class"
    "End Class"
  ]) @keyword.type

(keyword
  [
    "Public"
    "Private"
    "Default"
    "Const"
    "ByVal"
    "ByRef"
  ]) @keyword.modifier

(keyword
  "Me") @variable.builtin

; The objects of the hosts of VBScript, and the object Err.
((identifier) @variable.builtin
  (#match? @variable.builtin "^(?i)(err|wscript|application|request|response|server|session)$"))

; The constants of VBScript, such as vbCrLf.
((identifier) @constant.builtin
  (#match? @constant.builtin "^(?i)vb[a-z]+$"))

; The functions of VBScript that a program calls with no parentheses, as in
; MsgBox "Done".
((identifier) @function.builtin
  (#match? @function.builtin "^(?i)(msgbox|execute|executeglobal|randomize|now)$"))

(call
  name: (identifier) @function.call)

; The functions of VBScript.
((call
  name: (identifier) @function.builtin)
  (#match? @function.builtin "^(?i)(abs|array|asc[bw]?|atn|c(bool|byte|cur|date|dbl|int|lng|sng|str)|chr[bw]?|cos|createobject|date|date(add|diff|part|serial|value)|day|escape|eval|exp|filter|fix|format(currency|datetime|number|percent)|getlocale|getobject|getref|hex|hour|inputbox|instr(b|rev)?|int|is(array|date|empty|null|numeric|object)|join|[lu]bound|[lu]case|leftb?|lenb?|loadpicture|log|[lr]?trim|midb?|minute|month|monthname|msgbox|now|oct|replace|rgb|rightb?|rnd|round|scriptengine|second|setlocale|sgn|sin|space|split|sqr|strcomp|string|strreverse|tan|time|timer|timeserial|timevalue|typename|unescape|vartype|weekday|weekdayname|year)$"))

(member
  (identifier) @variable.member)

(member
  (call
    name: (identifier) @function.method.call))

; The name of a procedure and its parameters, as in Sub Main or
; Function Area(ByVal w, h).
((keyword
  [
    "Sub"
    "Function"
  ])
  .
  (identifier) @function)

((keyword
  [
    "Sub"
    "Function"
  ])
  .
  (call
    name: (identifier) @function))

((keyword
  [
    "Sub"
    "Function"
  ])
  .
  (call
    (element
      (identifier) @variable.parameter)))

; The name of a property, as in Property Get Name or Property Let Name(v).
((keyword
  "Property")
  .
  (keyword)
  .
  (identifier) @property)

((keyword
  "Property")
  .
  (keyword)
  .
  (call
    name: (identifier) @property))

((keyword
  "Property")
  .
  (keyword)
  .
  (call
    (element
      (identifier) @variable.parameter)))

; The name of a class, as in Class Stack or New Stack.
((keyword
  [
    "Class"
    "New"
  ])
  .
  (identifier) @type)

; The name of a constant, as in Const ForReading = 1.
((keyword
  "Const")
  .
  (identifier) @constant)
