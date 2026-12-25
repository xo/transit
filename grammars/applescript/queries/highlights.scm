; The highlights of the small AppleScript grammar. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "tell")
; finds one keyword. AppleScript does not use the case of a name, so the
; patterns that compare a name use a regular expression with (?i). When two
; patterns capture one node, the last one counts, so a pattern for a place
; comes after the pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(raw_data) @string.special

(number) @number

(boolean) @boolean

(constant) @constant.builtin

(operator) @operator

(possessive) @keyword.operator

(line_continuation) @punctuation.special

[
  ","
  ":"
] @punctuation.delimiter

[
  "("
  ")"
  "{"
  "}"
] @punctuation.bracket

(identifier) @variable

; The classes of AppleScript, such as text and alias.
((identifier) @type.builtin
  (#match? @type.builtin "^(?i)(alias|app|application|boolean|class|date|file|folder|integer|list|number|posix|real|record|string|text|unicode)$"))

; The values of AppleScript, such as linefeed and result.
((identifier) @constant.builtin
  (#match? @constant.builtin "^(?i)(applescript|linefeed|pi|quote|result|space|tab)$"))

; The commands of one word.
((identifier) @function.builtin
  (#match? @function.builtin "^(?i)(activate|beep|click|close|count|delay|delete|duplicate|exists|keystroke|launch|log|make|move|offset|open|quit|read|reveal|round|run|save|say|summarize|write)$"))

(command) @function.builtin

(keyword) @keyword

(keyword
  [
    "if"
    "then"
    "else"
    "end if"
  ]) @keyword.conditional

(keyword
  [
    "repeat"
    "times"
    "while"
    "until"
    "end repeat"
    "exit repeat"
  ]) @keyword.repeat

(keyword
  [
    "return"
    "exit"
  ]) @keyword.return

(keyword
  [
    "try"
    "error"
    "on error"
    "end try"
  ]) @keyword.exception

(keyword
  [
    "use"
    "using terms from"
    "end using terms from"
  ]) @keyword.import

(keyword
  [
    "on"
    "end"
  ]) @keyword.function

(keyword
  [
    "script"
    "end script"
  ]) @keyword.type

(keyword
  [
    "global"
    "local"
    "property"
  ]) @keyword.modifier

(keyword
  [
    "and"
    "as"
    "contain"
    "contains"
    "div"
    "does"
    "equal"
    "equals"
    "is"
    "isn't"
    "mod"
    "not"
    "or"
  ]) @keyword.operator

(keyword
  [
    "it"
    "its"
    "me"
    "my"
  ]) @variable.builtin

(call
  name: (identifier) @function.call)

; The label of a record, as in {name:"a"}.
(record
  (element
    .
    (identifier) @property
    .
    ":"))

; The class after as, as in x as text.
((keyword
  "as")
  .
  (identifier) @type)

((keyword
  "as")
  .
  (identifier) @type.builtin
  (#match? @type.builtin "^(?i)(alias|boolean|class|date|file|integer|list|number|posix|real|record|string|text|unicode)$"))

; The name of a property, as in property count : 0.
((keyword
  "property")
  .
  (identifier) @property)

; The name of a script object, as in script Counter.
((keyword
  "script")
  .
  (identifier) @type)

; The variable that holds the message of an error, as in on error msg.
((keyword
  "on error")
  .
  (identifier) @variable.parameter)

; The name of a handler and its parameters, as in on add(a, b) or
; on open theFiles, and the name after end.
((keyword
  [
    "on"
    "end"
  ])
  .
  (identifier) @function)

((keyword
  "on")
  .
  (call
    name: (identifier) @function))

((keyword
  "on")
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

((keyword
  "on")
  .
  (identifier)
  .
  (identifier) @variable.parameter)
