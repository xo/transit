; The highlights of the small AutoHotkey grammar. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt.
;
; A statement of the grammar is a list of items, so the patterns find the
; parts of a statement from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "If") finds one keyword. AutoHotkey does not use the case of a
; name, so the patterns that compare a name use a regular expression with
; (?i). When two patterns capture one node, the last one counts, so a
; pattern for a place comes after the pattern for the node.

(comment) @comment

[
  (string)
  (text)
  (replacement)
  (continuation_section)
] @string

(escape_sequence) @string.escape

(number) @number

(operator) @operator

(hotkey) @string.special.key

(hotstring) @string.special

(directive) @keyword.directive

[
  ","
  ":"
  "."
  "?."
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(forced_expression
  "%" @punctuation.special)

(identifier) @variable

(variable_reference) @variable.special

(label
  name: (identifier) @label)

(key
  name: (identifier) @property)

; The variables of AutoHotkey, such as A_Index.
((identifier) @variable.builtin
  (#match? @variable.builtin "^(?i)(a_[a-z0-9]+|this|super|base|clipboard|clipboardall|errorlevel)$"))

((identifier) @boolean
  (#match? @boolean "^(?i)(true|false)$"))

((identifier) @constant.builtin
  (#match? @constant.builtin "^(?i)unset$"))

(keyword) @keyword

(keyword
  [
    "Return"
    "Goto"
    "Gosub"
  ]) @keyword.return

(keyword
  [
    "If"
    "Else"
    "Switch"
    "Case"
    "Default"
  ]) @keyword.conditional

(keyword
  [
    "Loop"
    "For"
    "While"
    "Until"
    "Break"
    "Continue"
  ]) @keyword.repeat

(keyword
  [
    "Try"
    "Catch"
    "Finally"
    "Throw"
  ]) @keyword.exception

(keyword
  [
    "And"
    "Or"
    "Not"
    "In"
    "Is"
    "As"
    "New"
  ]) @keyword.operator

(keyword
  [
    "Class"
    "Extends"
  ]) @keyword.type

(keyword
  [
    "Global"
    "Local"
    "Static"
    "ByRef"
  ]) @keyword.modifier

(call
  name: (identifier) @function.call)

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.method.call))

; The functions of AutoHotkey, in a call, at the start of a statement and
; after a keyword, as in else Run "notepad.exe".
((call
  name: (identifier) @function.builtin)
  (#match? @function.builtin "^(?i)(abs|array|asc|ceil|chr|com(object|obj[a-z]+)|control[a-z]+|date(add|diff)|dir[a-z]+|dllcall|edit[a-z]+|exit(app)?|exp|file[a-z]+|float|floor|format(time)?|func|get(keystate|keyname|keysc|keyvk|method)|gui|gui(ctrl)?from[a-z]+|has(base|method|prop)|hotkey|hotstring|il_[a-z]+|image(search)?|ini(read|write|delete)|input(box|hook)|instr|integer|is(byref|func|label|number|object|set|integer|digit|space|alpha)|keywait|ln|log|loadpicture|ltrim|map|max|menu(bar|fromhandle|select)?|min|mod|mouse[a-z]+|msgbox|number|num(get|put)|obj[a-z]+|on(clipboardchange|error|exit|message)|ord|outputdebug|persistent|pixel[a-z]+|post(message)|process[a-z]+|random|reg(deletekey|delete|exmatch|exreplace|read|write|createkey)|reload|round|rtrim|run(as|wait)?|send(event|input|level|message|mode|play|text)?|set[a-z]+|sleep|sort|sound[a-z]+|splitpath|sqrt|statusbar[a-z]+|str(compare|get|len|lower|put|ptr|replace|split|title|upper)|string|subs?tr|suspend|sysget|thread|tooltip|tray(seticon|tip)|trim|type|varsetcapacity|varsetstrcapacity|win[a-z]+)$"))

; The patterns below name the parent statement and the first item, so that
; only the first name of a statement is a command.
((statement
  .
  (identifier) @function.builtin)
  (#match? @function.builtin "^(?i)(blockinput|click|clipwait|control[a-z]*|coordmode|critical|detecthidden(text|windows)|dir[a-z]+|edit[a-z]*|exit(app)?|file[a-z]+|formattime|gui(control(get)?)?|hotkey|hotstring|if(msgbox|winactive|winexist|winnotactive|winnotexist)|imagesearch|ini(read|write|delete)|input(box)?|keywait|keyhistory|list(hotkeys|lines|vars)|menu|mouse[a-z]+|msgbox|onexit|outputdebug|pause|pixel[a-z]+|postmessage|process[a-z]*|random|reg(delete|read|write)|reload|run(as|wait)?|send(event|input|level|message|mode|play|raw|text)?|set[a-z]+|sleep|sort|sound[a-z]+|splashtexto(n|ff)|splitpath|stringreplace|suspend|sysget|thread|tooltip|traytip|urldownloadtofile|win[a-z]+)$"))

((statement
  (keyword
    [
      "Else"
      "Try"
      "Finally"
    ])
  .
  (identifier) @function.builtin)
  (#match? @function.builtin "^(?i)(click|exitapp|file[a-z]+|msgbox|reload|run(wait)?|send(event|input|text)?|set[a-z]+|sleep|tooltip|win[a-z]+)$"))

; The name of a command of version 1, as in Sleep, 1000.
(command
  name: (identifier) @function.builtin)

; The name of a function and its parameters, as in Add(a, b) { or
; Add(a, b) => a + b.
(statement
  .
  (call
    name: (identifier) @function)
  .
  "{")

(statement
  .
  (call
    (element
      .
      (identifier) @variable.parameter))
  .
  "{")

((statement
  .
  (call
    name: (identifier) @function)
  .
  (operator) @operator)
  (#eq? @operator "=>"))

((statement
  .
  (call
    (element
      .
      (identifier) @variable.parameter))
  .
  (operator) @operator)
  (#eq? @operator "=>"))

(statement
  .
  (keyword
    [
      "Static"
      "Else"
    ])
  .
  (call
    name: (identifier) @function)
  .
  "{")

((statement
  .
  (keyword
    [
      "Static"
      "Else"
    ])
  .
  (call
    name: (identifier) @function)
  .
  (operator) @operator)
  (#eq? @operator "=>"))

; A function whose brace is on the next line.
((statement
  .
  (call
    name: (identifier) @function)
  .)
  .
  (comment)*
  .
  (statement
    .
    "{"))

; A parameter with ByRef, as in Swap(ByRef a, ByRef b).
(call
  (element
    .
    (keyword
      "ByRef")
    .
    (identifier) @variable.parameter))

; The get and the set of a property.
((statement
  .
  (identifier) @keyword.function
  .
  "{")
  (#match? @keyword.function "^(?i)(get|set)$"))

((statement
  .
  (identifier) @keyword.function
  .
  (operator) @operator)
  (#match? @keyword.function "^(?i)(get|set)$")
  (#eq? @operator "=>"))

; The name of a class, as in class A extends B, new A() or x is Integer.
((keyword
  [
    "Class"
    "Extends"
    "New"
    "Is"
  ])
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

; The key of an object on one line, as in {a: 1, b: 2}.
([
  "{"
  ","
]
  .
  (identifier) @property
  .
  ":")

; The label after goto or gosub.
((keyword
  [
    "Goto"
    "Gosub"
  ])
  .
  (identifier) @label)
