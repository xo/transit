; The highlights of the Makefile grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so a pattern for
; a place comes after the pattern for the node.

(comment) @comment

(string) @string

(keyword) @keyword

(keyword
  [
    "ifeq"
    "ifneq"
    "ifdef"
    "ifndef"
    "else"
    "endif"
  ]) @keyword.conditional

(keyword
  [
    "include"
    "-include"
    "sinclude"
  ]) @keyword.import

(keyword
  [
    "define"
    "endef"
  ]) @keyword.function

(variable_name) @variable

(automatic_variable) @variable.builtin

(function_name) @function.builtin

(operator) @operator

(recipe_prefix) @operator

(rule
  [
    ":"
    "::"
    "&:"
    "&::"
    "|"
  ] @operator)

(targets
  (word) @function)

; A special target, such as .PHONY or .DEFAULT.
((targets
  (word) @constant.builtin)
  (#match? @constant.builtin "^\\.[A-Z_]+$"))

(prerequisites
  (word) @string.special.path)

(include_directive
  (word) @string.special.path)

(variable_reference
  ":" @punctuation.delimiter)

[
  ","
  ";"
] @punctuation.delimiter

[
  "$("
  "${"
] @punctuation.special

(variable_reference
  [
    ")"
    "}"
  ] @punctuation.special)

(function_call
  [
    ")"
    "}"
  ] @punctuation.special)

(arguments
  [
    "("
    ")"
  ] @punctuation.bracket)
