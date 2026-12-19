; The highlights of the small grammar of Nushell. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; The grammar reads a command as a list of items, so the patterns find a
; keyword from the name of the command or from the word itself. When two
; patterns capture one node, the last one counts, so a pattern for a place
; comes after the pattern for the node.

(comment) @comment

[
  (string)
  (raw_string)
  (backtick_string)
  (interpolation)
] @string

(string_content) @string

(escape_sequence) @string.escape

(number) @number

(path) @string.special.path

(flag) @variable.parameter

(key) @property

(variable) @variable

((variable) @variable.builtin
  (#any-of? @variable.builtin "$env" "$in" "$nu"))

(member) @variable.member

(operator) @operator

(redirection) @operator

"|" @operator

[
  ","
  ":"
  ";"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(interpolation
  (parenthesized
    [
      "("
      ")"
    ] @punctuation.special))

((word) @boolean
  (#any-of? @boolean "true" "false"))

((word) @constant.builtin
  (#eq? @constant.builtin "null"))

; An operator with a name, such as and or starts-with.
((word) @keyword.operator
  (#any-of? @keyword.operator
    "and" "or" "xor" "not" "mod" "in" "not-in" "starts-with" "ends-with"
    "like" "not-like" "bit-and" "bit-or" "bit-xor" "bit-shl" "bit-shr"))

; The keywords that can come after the start of a command.
((word) @keyword.conditional
  (#eq? @keyword.conditional "else"))

((word) @keyword.exception
  (#eq? @keyword.exception "catch"))

; The name of a command.
(command
  name: (word) @function.call)

((command
  name: (word) @keyword)
  (#any-of? @keyword "alias" "module" "overlay" "do" "export" "hide"
    "export-env"))

((command
  name: (word) @keyword.import)
  (#any-of? @keyword.import "use" "source" "source-env"))

((command
  name: (word) @keyword.storage)
  (#any-of? @keyword.storage "let" "mut" "const"))

((command
  name: (word) @keyword.conditional)
  (#any-of? @keyword.conditional "if" "match"))

((command
  name: (word) @keyword.repeat)
  (#any-of? @keyword.repeat "for" "while" "loop" "break" "continue"))

((command
  name: (word) @keyword.return)
  (#eq? @keyword.return "return"))

((command
  name: (word) @keyword.exception)
  (#any-of? @keyword.exception "try" "error"))

; The name of a variable, as in let x = 1 or for x in.
((command
  name: (word) @keyword.storage
  .
  (word) @variable)
  (#any-of? @keyword.storage "let" "mut" "const"))

((command
  name: (word) @keyword.repeat
  .
  (word) @variable)
  (#eq? @keyword.repeat "for"))

; The name of a command, as in def greet, and its parameters, as in
; [name: string, count].
(keyword) @keyword.function

((keyword)
  .
  [
    (word)
    (string)
    (raw_string)
  ] @function)

((keyword)
  .
  (_)
  .
  (list
    (command
      (key) @variable.parameter)))

((keyword)
  .
  (_)
  .
  (list
    (command
      name: (word) @variable.parameter)))

((keyword)
  .
  (_)
  .
  (list
    (command
      (key)
      .
      (word) @type)))

; The parameters of a closure, as in {|x| $x * 2}.
(block
  .
  "|"
  .
  (command
    (word) @variable.parameter))
