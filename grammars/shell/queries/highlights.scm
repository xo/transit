; The highlights of the shell grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so a pattern for
; a place comes after the pattern for the node.

(comment) @comment

[
  (string)
  (raw_string)
  (ansi_c_string)
  (heredoc_body)
] @string

(backtick_substitution) @string.special

[
  (heredoc_start)
  (heredoc_end)
] @label

(number) @number

((word) @number
  (#match? @number "^[0-9]+$"))

; An option of a command, such as -l or --help.
(command
  argument: (word) @variable.parameter
  (#match? @variable.parameter "^--?[A-Za-z0-9]"))

(test_command
  (word) @operator
  (#match? @operator "^-[a-z]+$"))

(command_name
  (word) @function.call)

((command_name
  (word) @function.builtin)
  (#match? @function.builtin "^(\\.|:|alias|bg|bind|break|builtin|caller|cd|command|compgen|complete|continue|declare|dirs|disown|echo|enable|eval|exec|exit|export|false|fc|fg|getopts|hash|help|history|jobs|kill|let|local|logout|mapfile|popd|printf|pushd|pwd|read|readarray|readonly|return|set|shift|shopt|source|suspend|test|times|trap|true|type|typeset|ulimit|umask|unalias|unset|wait)$"))

(function_definition
  name: (word) @function)

[
  (variable_name)
  (simple_expansion)
] @variable

((simple_expansion) @variable.builtin
  (#match? @variable.builtin "^\\$[0-9@?#$!*-]$"))

(keyword) @keyword

(keyword
  [
    "if"
    "then"
    "else"
    "elif"
    "fi"
  ]) @keyword.conditional

(keyword
  [
    "while"
    "until"
    "do"
    "done"
  ]) @keyword.repeat

[
  "case"
  "esac"
] @keyword.conditional

[
  "for"
  "select"
] @keyword.repeat

"in" @keyword

"function" @keyword.function

(keyword
  [
    "{"
    "}"
  ]) @punctuation.bracket

(operator) @operator

[
  "|"
  "|&"
  "&&"
  "||"
  "&"
] @operator

[
  ";"
  ";;"
  ";&"
  ";;&"
] @punctuation.delimiter

[
  "("
  ")"
  "(("
  "))"
  "["
  "]"
  "[["
  "]]"
] @punctuation.bracket

[
  "${"
  "$("
  "$(("
  "<("
  ">("
] @punctuation.special

(expansion
  "}" @punctuation.special)
