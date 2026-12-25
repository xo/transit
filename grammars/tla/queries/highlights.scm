; The highlights of the small TLA+ grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; definition from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "MODULE")
; finds one keyword. A node operator holds an anonymous node for each
; operator, such as "==", but not for a word after a backslash. When two
; patterns capture one node, the last one counts, so a pattern for a place
; comes after the pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(number) @number

((number) @number.float
  (#match? @number.float "[.]"))

(boolean) @boolean

(separator) @punctuation.special

(step) @label

(operator) @operator

(operator
  [
    "=="
    "≜"
    ":"
    "->"
    "|->"
    "."
  ]) @punctuation.delimiter

; An operator that is a word, as in \in or \cup.
((operator) @keyword.operator
  (#match? @keyword.operator "^\\\\[A-Za-z]"))

; A quantifier, as in \A x \in S.
((operator) @keyword
  (#any-of? @keyword "\\A" "\\AA" "\\E" "\\EE" "∀" "∃"))

[
  ","
  ";"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
  "<<"
  ">>"
  "⟨"
  "⟩"
] @punctuation.bracket

(identifier) @variable

((identifier) @type.builtin
  (#any-of? @type.builtin "BOOLEAN" "Int" "Nat" "Real" "STRING" "Seq"))

; Weak and strong fairness, as in WF_vars(Next).
((identifier) @function.builtin
  (#match? @function.builtin "^[WS]F_"))

(keyword) @keyword

(keyword
  [
    "CASE"
    "ELSE"
    "IF"
    "OTHER"
    "THEN"
    "else"
    "elsif"
    "if"
    "then"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "do"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "EXTENDS"
    "INSTANCE"
    "MODULE"
  ]) @keyword.import

(keyword
  [
    "DOMAIN"
    "ENABLED"
    "SUBSET"
    "UNCHANGED"
    "UNION"
  ]) @keyword.operator

(keyword
  "return") @keyword.return

[
  (algorithm_start)
  (algorithm_end)
] @keyword.directive

; The name of a module, as in MODULE Clock or EXTENDS Naturals, Sequences.
(_
  (keyword
    [
      "INSTANCE"
      "MODULE"
    ])
  .
  (identifier) @module)

(source_file
  (keyword
    "EXTENDS")
  .
  (identifier) @module
  .
  (","
    .
    (identifier) @module)*)

; The name of a definition, as in Init == or Max(a, b) == or f[n \in Nat] ==.
(source_file
  (identifier) @function
  .
  (operator
    [
      "=="
      "≜"
    ]))

(source_file
  (identifier) @function
  .
  [
    (list)
    (array)
  ]
  .
  (operator
    [
      "=="
      "≜"
    ]))

(algorithm
  (identifier) @function
  .
  (operator
    "=="))

; The key of a record, as in [type |-> "ack"] or [type : Kinds].
(array
  (identifier) @variable.member
  .
  (operator
    [
      ":"
      "|->"
    ]))

; A field of a record, as in m.type.
(_
  (operator
    ".")
  .
  (identifier) @variable.member)

; The name of an algorithm, a process, a procedure or a macro.
(algorithm
  (algorithm_start)
  .
  (identifier) @function)

(_
  (keyword
    [
      "call"
      "macro"
      "procedure"
      "process"
    ])
  .
  (identifier) @function)

; A label, as in Loop: while TRUE do, and the label after goto.
(algorithm
  (identifier) @label
  .
  (operator
    ":"))

(object
  (identifier) @label
  .
  (operator
    ":")
  .
  (keyword))

(_
  (keyword
    "goto")
  .
  (identifier) @label)
