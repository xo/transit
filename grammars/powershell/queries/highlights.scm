; The highlights of the small PowerShell grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the name of a
; command from the place of an item. A node keyword holds an anonymous node
; with the name of the keyword, so a pattern such as (keyword "function")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

[
  (string)
  (verbatim_string)
  (here_string)
  (verbatim_here_string)
] @string

(escape_sequence) @string.escape

(number) @number

(path) @string.special.path

(type) @type

[
  (variable)
  (splat)
] @variable

((variable) @variable.builtin
  (#match? @variable.builtin "^\\$(?i)(_|args|error|home|host|input|lastexitcode|matches|myinvocation|pscmdlet|psitem|psscriptroot|pwd|this|env:.*)$"))

((variable) @boolean
  (#match? @boolean "^\\$(?i)(true|false)$"))

((variable) @constant.builtin
  (#match? @constant.builtin "^\\$(?i)null$"))

(parameter) @variable.parameter

(operator) @operator

((operator) @keyword.operator
  (#match? @keyword.operator "^-[A-Za-z]"))

[
  "|"
  "&&"
  "||"
] @operator

[
  ","
  ";"
  "."
  "?."
] @punctuation.delimiter

"::" @operator

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
  "@("
  "@{"
] @punctuation.bracket

(subexpression
  [
    "$("
    ")"
  ] @punctuation.special)

(call
  name: (identifier) @function.call)

(member
  (identifier) @variable.member)

(member
  (call
    name: (identifier) @function.method.call))

; The name of a command: the first item of a command, a name after =, or
; a name with a hyphen, such as Get-ChildItem.
(command
  .
  (identifier) @function.call)

(command
  (operator) @_operator
  .
  (identifier) @function.call
  (#eq? @_operator "="))

((identifier) @function.call
  (#match? @function.call "^[A-Za-z]+-[A-Za-z]"))

; The key of a hash table, as in @{ Name = 'x' }.
(hash_table
  (command
    .
    (identifier) @property))

; An attribute, such as [Parameter(Mandatory)] or [CmdletBinding()].
(index
  (command
    .
    (call
      name: (identifier) @attribute)))

(keyword) @keyword

(keyword
  [
    "if"
    "elseif"
    "else"
    "switch"
  ]) @keyword.conditional

(keyword
  [
    "for"
    "foreach"
    "while"
    "do"
    "until"
    "break"
    "continue"
  ]) @keyword.repeat

(keyword
  [
    "return"
    "exit"
  ]) @keyword.return

(keyword
  [
    "function"
    "filter"
    "workflow"
    "configuration"
  ]) @keyword.function

(keyword
  [
    "try"
    "catch"
    "finally"
    "throw"
    "trap"
  ]) @keyword.exception

(keyword
  [
    "class"
    "enum"
  ]) @keyword.type

(keyword
  "using") @keyword.import

; The name of a function, as in function Get-Greeting { }.
(command
  (keyword
    [
      "function"
      "filter"
      "workflow"
      "configuration"
    ])
  .
  (identifier) @function)

; The name of a class or of an enum.
(command
  (keyword
    [
      "class"
      "enum"
    ])
  .
  (identifier) @type)
