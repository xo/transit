; The highlights of the small grammar of fish. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a command as a list of words, so the patterns find a
; keyword from the name of the command. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

[
  (string)
  (raw_string)
] @string

(escape_sequence) @string.escape

(number) @number

(option) @variable.parameter

(variable) @variable

((variable) @variable.builtin
  (#match? @variable.builtin "^\\$(argv|status|pipestatus|fish_pid|last_pid|PWD|HOME|USER|history|hostname|version)$"))

(redirect
  operator: (operator) @operator)

[
  "|"
  "&|"
  "&&"
  "||"
  "&"
] @operator

";" @punctuation.delimiter

[
  "("
  "$("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

"," @punctuation.delimiter

; The name of a command, and the builtins of fish.
(command
  name: (word) @function.call)

((command
  name: (word) @function.builtin)
  (#any-of? @function.builtin
    "abbr" "alias" "argparse" "bg" "bind" "builtin" "cd" "command"
    "commandline" "complete" "contains" "count" "dirh" "dirs" "disown"
    "echo" "emit" "eval" "exec" "exit" "false" "fg" "functions" "history"
    "jobs" "math" "printf" "pwd" "random" "read" "realpath" "set"
    "set_color" "source" "status" "string" "test" "time" "true" "type"
    "ulimit" "wait"))

((command
  name: (word) @keyword)
  (#any-of? @keyword "begin" "end"))

((command
  name: (word) @keyword.conditional)
  (#any-of? @keyword.conditional "if" "else" "switch" "case"))

((command
  name: (word) @keyword.repeat)
  (#any-of? @keyword.repeat "for" "while" "break" "continue"))

((command
  name: (word) @keyword.operator)
  (#any-of? @keyword.operator "and" "or" "not"))

((command
  name: (word) @keyword.return)
  (#eq? @keyword.return "return"))

; The variable and the word in of a for loop, and the if of else if.
((command
  name: (word) @keyword.repeat
  .
  argument: (word) @variable
  .
  argument: (word) @keyword)
  (#eq? @keyword.repeat "for")
  (#eq? @keyword "in"))

((command
  name: (word) @keyword.conditional
  .
  argument: (word) @keyword.conditional)
  (#any-of? @keyword.conditional "else" "if"))

; The command after if, while, and, or and not, as in if test -f x.
((command
  name: (word) @keyword.conditional
  .
  argument: (word) @function.call)
  (#any-of? @keyword.conditional "if"))

((command
  name: (word) @keyword.conditional
  .
  argument: (word) @function.builtin)
  (#any-of? @keyword.conditional "if")
  (#any-of? @function.builtin
    "abbr" "alias" "argparse" "bg" "bind" "builtin" "cd" "command"
    "commandline" "complete" "contains" "count" "dirh" "dirs" "disown"
    "echo" "emit" "eval" "exec" "exit" "false" "fg" "functions" "history"
    "jobs" "math" "printf" "pwd" "random" "read" "realpath" "set"
    "set_color" "source" "status" "string" "test" "time" "true" "type"
    "ulimit" "wait"))

((command
  name: (word) @keyword.repeat
  .
  argument: (word) @function.call)
  (#any-of? @keyword.repeat "while"))

((command
  name: (word) @keyword.repeat
  .
  argument: (word) @function.builtin)
  (#any-of? @keyword.repeat "while")
  (#any-of? @function.builtin
    "abbr" "alias" "argparse" "bg" "bind" "builtin" "cd" "command"
    "commandline" "complete" "contains" "count" "dirh" "dirs" "disown"
    "echo" "emit" "eval" "exec" "exit" "false" "fg" "functions" "history"
    "jobs" "math" "printf" "pwd" "random" "read" "realpath" "set"
    "set_color" "source" "status" "string" "test" "time" "true" "type"
    "ulimit" "wait"))

((command
  name: (word) @keyword.operator
  .
  argument: (word) @function.call)
  (#any-of? @keyword.operator "and" "or" "not"))

((command
  name: (word) @keyword.operator
  .
  argument: (word) @function.builtin)
  (#any-of? @keyword.operator "and" "or" "not")
  (#any-of? @function.builtin
    "abbr" "alias" "argparse" "bg" "bind" "builtin" "cd" "command"
    "commandline" "complete" "contains" "count" "dirh" "dirs" "disown"
    "echo" "emit" "eval" "exec" "exit" "false" "fg" "functions" "history"
    "jobs" "math" "printf" "pwd" "random" "read" "realpath" "set"
    "set_color" "source" "status" "string" "test" "time" "true" "type"
    "ulimit" "wait"))

; The name of a function, as in function greet.
((command
  name: (word) @keyword.function
  .
  argument: (word) @function)
  (#eq? @keyword.function "function"))

; The name of a variable, as in set -l name value.
((command
  name: (word) @function.builtin
  .
  argument: (option)*
  .
  argument: (word) @variable)
  (#eq? @function.builtin "set"))

(index
  (word) @number)
