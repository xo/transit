; The highlights of the grammar of a batch file. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so a pattern for
; a place comes after the pattern for the node.

(comment) @comment

(label) @label

(string) @string

(escape) @string.escape

((word) @number
  (#match? @number "^[0-9]+$"))

[
  (variable)
  (variable_name)
] @variable

; The arguments of a batch file and the variables of a loop, such as %1,
; %~dp0, %* and %%i.
((variable) @variable.parameter
  (#match? @variable.parameter "^%(%|~|[0-9*])"))

(option) @variable.parameter

(operator) @operator

[
  "("
  ")"
] @punctuation.bracket

(command
  name: (word) @function.call)

((command
  name: (word) @function.builtin)
  (#match? @function.builtin "^(?i)(assoc|break|cd|chdir|cls|color|copy|date|del|dir|endlocal|erase|ftype|md|mkdir|mklink|move|path|pause|popd|prompt|pushd|rd|ren|rename|rmdir|setlocal|shift|start|time|title|type|ver|verify|vol)$"))

((command
  name: (word) @keyword.return)
  (#match? @keyword.return "^(?i)exit$"))

(call_command
  name: (word) @function.call)

(keyword) @keyword

(echo_command
  name: (keyword) @function.builtin)

((echo_command
  (echo_text) @constant.builtin)
  (#match? @constant.builtin "^(?i)(on|off)$"))

(keyword
  [
    "if"
    "else"
  ]) @keyword.conditional

(keyword
  [
    "for"
    "in"
    "do"
  ]) @keyword.repeat

(keyword
  [
    "not"
    "equ"
    "neq"
    "lss"
    "leq"
    "gtr"
    "geq"
  ]) @keyword.operator

(keyword
  "call") @keyword.function
