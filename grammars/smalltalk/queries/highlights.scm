; The highlights of the small Smalltalk grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find a message and the
; header of a method from the order of the items. When two patterns capture
; one node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(string) @string

(symbol) @string.special.symbol

(character) @character

(number) @number

((number) @number.float
  (#match? @number.float "^[0-9_]+([.]|[ed])"))

(boolean) @boolean

(nil) @constant.builtin

(pseudo_variable) @variable.builtin

(identifier) @variable

; The assignment of an old source of Squeak, as in x _ 1.
((identifier) @operator
  (#eq? @operator "_"))

(global) @type

(block_parameter) @variable.parameter

(assignment) @operator

(assignment
  (target) @variable)

(operator) @operator

(return) @keyword.return

(bang) @punctuation.special

[
  "."
  ";"
  ":"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
  "#("
  "##("
  "#["
  "#{"
] @punctuation.bracket

; A message with arguments, as in at: 1 put: 2.
(keyword) @function.method.call

((keyword) @keyword.conditional
  (#any-of? @keyword.conditional
    "and:" "caseOf:" "ifEmpty:" "ifFalse:" "ifNil:" "ifNotEmpty:" "ifNotNil:"
    "ifTrue:" "or:" "otherwise:"))

((keyword) @keyword.repeat
  (#any-of? @keyword.repeat
    "do:" "doWithIndex:" "keysAndValuesDo:" "reverseDo:" "separatedBy:"
    "timesRepeat:" "to:" "by:" "whileFalse:" "whileTrue:" "withIndexDo:"))

((keyword) @keyword.exception
  (#any-of? @keyword.exception "ensure:" "ifCurtailed:" "on:" "signal:"))

; A message with no argument, after a receiver that is not a plain name, as
; in OrderedCollection new or self size.
(_
  [
    (array)
    (block)
    (global)
    (list)
    (literal_array)
    (number)
    (pseudo_variable)
    (string)
  ]
  .
  (identifier) @function.method.call)

; A message to the same receiver, as in ; cr.
(_
  ";"
  .
  (identifier) @function.method.call)

((identifier) @keyword.repeat
  (#any-of? @keyword.repeat "repeat" "whileFalse" "whileTrue"))

; The class side, as in Foo class >> new.
((identifier) @keyword
  (#eq? @keyword "class"))

; The name of a new class, as in Object subclass: #Counter.
(_
  (keyword) @function.method.call
  .
  (symbol) @type.definition
  (#match? @function.method.call "^(subclass|variableSubclass|immediateSubclass|named|trait):$"))

; The header of a method in the chunk format, right after a !.
(source_file
  (bang)
  .
  (identifier) @function)

(source_file
  (bang)
  .
  (keyword) @function
  .
  (identifier) @variable.parameter)

; The header of a method after its class, as in Counter >> increment.
(_
  (operator
    ">>")
  .
  (identifier) @function)

(_
  (operator
    ">>")
  .
  (keyword) @function
  .
  (identifier) @variable.parameter)

(_
  (operator
    ">>")
  .
  (operator) @function)

; A pragma, as in <primitive: 60> or <script>.
(_
  (operator
    "<") @punctuation.bracket
  .
  (keyword) @attribute
  .
  [
    (global)
    (identifier)
    (number)
    (string)
    (symbol)
  ]
  .
  (operator
    ">") @punctuation.bracket)

(_
  (operator
    "<") @punctuation.bracket
  .
  (identifier) @attribute
  .
  (operator
    ">") @punctuation.bracket)
