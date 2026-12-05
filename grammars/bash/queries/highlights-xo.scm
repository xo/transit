; xo wrote this file (D151). It adds to the highlight query of
; tree-sitter-bash, highlights.scm, which is copied from that repository. It
; comes after highlights.scm, so its patterns win for the nodes that both
; capture.
;
; The parts of a string, a heredoc or a word that the shell interpolates:
; $name, ${name}, ${name:-word}, $(command) and $((expression)). An editor
; colors them apart from the string around them.

; $name, $1, $@ and $#: the $ is part of the variable.
(simple_expansion
  "$" @variable)

(simple_expansion
  (variable_name) @variable)

(simple_expansion
  (special_variable_name) @variable.builtin)

; ${name}, ${name:-word} and the other forms of an expansion.
(expansion
  [
    "${"
    "}"
  ] @punctuation.special)

(expansion
  (variable_name) @variable)

(expansion
  (special_variable_name) @variable.builtin)

(expansion
  operator: _ @keyword.operator)

; $(command) and `command`. The command inside keeps its own colors.
(command_substitution
  [
    "$("
    ")"
    "`"
  ] @punctuation.bracket)

; $((expression)).
(arithmetic_expansion
  [
    "$(("
    "))"
  ] @punctuation.special)

; A number is a part of an arithmetic expression, at any depth.
(number) @number
