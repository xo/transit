; The highlights of the small CMake grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The names of the commands have no case, so the patterns match them with
; (?i). When two patterns capture one node, the last one counts, so a
; pattern for a place comes after the pattern for the node.

[
  (line_comment)
  (bracket_comment)
] @comment

[
  (quoted_argument)
  (bracket_argument)
] @string

(escape_sequence) @string.escape

[
  "("
  ")"
] @punctuation.bracket

";" @punctuation.delimiter

(variable_reference
  [
    "${"
    "$ENV{"
    "$CACHE{"
    "}"
  ] @punctuation.special)

(variable) @variable

(generator_expression
  [
    "$<"
    ">"
  ] @punctuation.special)

(generator_expression
  [
    ":"
    ","
  ] @punctuation.delimiter)

; The name of a generator expression, as in $<CONFIG:Debug>.
(generator_expression
  .
  (text) @function.builtin)

; A word in capitals is a keyword of a command, such as PRIVATE or STATUS.
(command
  (unquoted_argument) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

(argument_list
  (unquoted_argument) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

(command
  (unquoted_argument) @boolean
  (#match? @boolean "^(?i)(on|off|yes|no|true|false|y|n|ignore|notfound)$"))

; The operators of a condition, as in if(NOT A AND B).
(command
  (unquoted_argument) @keyword.operator
  (#any-of? @keyword.operator
    "NOT" "AND" "OR" "COMMAND" "POLICY" "TARGET" "TEST" "DEFINED" "EXISTS"
    "IS_NEWER_THAN" "IS_DIRECTORY" "IS_SYMLINK" "IS_ABSOLUTE" "IS_READABLE"
    "IS_WRITABLE" "IS_EXECUTABLE" "MATCHES" "LESS" "GREATER" "EQUAL"
    "LESS_EQUAL" "GREATER_EQUAL" "STRLESS" "STRGREATER" "STREQUAL"
    "STRLESS_EQUAL" "STRGREATER_EQUAL" "VERSION_LESS" "VERSION_GREATER"
    "VERSION_EQUAL" "VERSION_LESS_EQUAL" "VERSION_GREATER_EQUAL" "PATH_EQUAL"
    "IN_LIST"))

(argument_list
  (unquoted_argument) @keyword.operator
  (#any-of? @keyword.operator
    "NOT" "AND" "OR" "COMMAND" "POLICY" "TARGET" "TEST" "DEFINED" "EXISTS"
    "IS_NEWER_THAN" "IS_DIRECTORY" "IS_SYMLINK" "IS_ABSOLUTE" "IS_READABLE"
    "IS_WRITABLE" "IS_EXECUTABLE" "MATCHES" "LESS" "GREATER" "EQUAL"
    "LESS_EQUAL" "GREATER_EQUAL" "STRLESS" "STRGREATER" "STREQUAL"
    "STRLESS_EQUAL" "STRGREATER_EQUAL" "VERSION_LESS" "VERSION_GREATER"
    "VERSION_EQUAL" "VERSION_LESS_EQUAL" "VERSION_GREATER_EQUAL" "PATH_EQUAL"
    "IN_LIST"))

(command
  name: (identifier) @function.call)

(command
  name: (identifier) @keyword.conditional
  (#match? @keyword.conditional "^(?i)(if|elseif|else|endif)$"))

(command
  name: (identifier) @keyword.repeat
  (#match? @keyword.repeat
    "^(?i)(foreach|endforeach|while|endwhile|break|continue)$"))

(command
  name: (identifier) @keyword.function
  (#match? @keyword.function "^(?i)(function|endfunction|macro|endmacro)$"))

(command
  name: (identifier) @keyword.return
  (#match? @keyword.return "^(?i)return$"))

(command
  name: (identifier) @keyword
  (#match? @keyword "^(?i)(block|endblock)$"))

(command
  name: (identifier) @keyword.import
  (#match? @keyword.import "^(?i)(include|find_package|add_subdirectory)$"))

; The parameters of a function or a macro, and its name, as in
; function(name arg1 arg2). A pattern that tests the name of a command
; captures it with its own capture name, because the highlighter colors
; each capture. The highlighter drops the other matches of a node that a
; later pattern captures, so one pattern captures the name and the
; parameters.
(command
  name: (identifier) @keyword.function
  .
  (unquoted_argument) @function
  (unquoted_argument)* @variable.parameter
  (#match? @keyword.function "^(?i)(function|macro)$"))

; The variable that set, unset, option and foreach name.
(command
  name: (identifier) @function.call
  .
  (unquoted_argument) @variable
  (#match? @function.call "^(?i)(set|unset|option)$"))

(command
  name: (identifier) @keyword.repeat
  .
  (unquoted_argument) @variable
  (#match? @keyword.repeat "^(?i)foreach$"))
