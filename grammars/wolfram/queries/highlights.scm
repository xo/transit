; The highlights of the small grammar of the Wolfram Language. xo wrote this
; file (D145). It uses only the capture names of styles/captures.txt.
;
; The language has no reserved words, so the patterns find a control
; structure, such as If or Module, from the name of a call. A symbol of the
; system starts with a capital letter. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

; The header of a package or a cell, as in (* ::Section:: *).
((comment) @comment.documentation
  (#match? @comment.documentation "^[(][*]\\s*::[A-Za-z]+::"))

(string) @string

(escape_sequence) @string.escape

(number) @number

((number) @number.float
  (#match? @number.float "^[0-9]*[.]"))

(slot) @variable.builtin

(out) @variable.builtin

(named_character) @character.special

(box) @punctuation.special

(operator) @operator

(operator
  [
    "->"
    ":>"
    "::"
    ":"
  ]) @punctuation.delimiter

(operator
  [
    "<<"
    ">>"
    ">>>"
  ]) @keyword.import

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
  "<|"
  "|>"
] @punctuation.bracket

(symbol) @variable

; A symbol of the system or of a package, as in All or Red.
((symbol) @constant
  (#match? @constant "^[$]?[A-Z]"))

((symbol) @constant.builtin
  (#any-of? @constant.builtin
    "$Aborted" "$Failed" "All" "Automatic" "ComplexInfinity" "Degree" "E"
    "EulerGamma" "GoldenRatio" "I" "Indeterminate" "Infinity" "Missing" "None"
    "Null" "Pi"))

((symbol) @boolean
  (#any-of? @boolean "True" "False"))

; A context, as in << Foo`Bar`.
((symbol) @module
  (#match? @module "`$"))

; The name of an option, as in PlotRange -> All.
(element
  .
  (symbol) @property
  .
  (operator
    [
      "->"
      ":>"
    ]))

; The function of a call, as in f[x] or Plot[x, {x, 0, 1}].
(call
  function: (symbol) @function.call)

(call
  function: (symbol) @function.builtin
  (#match? @function.builtin "^[$]?[A-Z][A-Za-z0-9$]*$"))

(call
  function: (symbol) @keyword
  (#any-of? @keyword
    "Block" "Compile" "DynamicModule" "Evaluate" "Function" "Hold"
    "HoldComplete" "HoldForm" "HoldPattern" "Module" "Unevaluated" "With"))

(call
  function: (symbol) @keyword.conditional
  (#any-of? @keyword.conditional "Condition" "If" "Piecewise" "Switch" "Which"))

(call
  function: (symbol) @keyword.repeat
  (#any-of? @keyword.repeat
    "Break" "Continue" "Do" "For" "ParallelDo" "ParallelTable" "Table"
    "While"))

(call
  function: (symbol) @keyword.exception
  (#any-of? @keyword.exception
    "Abort" "Catch" "Check" "Confirm" "Enclose" "Quiet" "Throw"))

(call
  function: (symbol) @keyword.return
  (#eq? @keyword.return "Return"))

(call
  function: (symbol) @keyword.import
  (#any-of? @keyword.import
    "Begin" "BeginPackage" "End" "EndPackage" "Get" "Import" "Needs"
    "PacletInstall"))

; The name of a function in its definition, as in f[x_] := x.
(_
  (call
    function: (symbol) @function)
  .
  (operator
    [
      "="
      ":="
      "^="
      "^:="
    ]))

; A definition with a condition, as in f[x_] /; x > 0 := x.
(_
  (call
    function: (symbol) @function)
  .
  (operator
    "/;"))

; The name of a message, as in f::usage.
(_
  (symbol) @function
  .
  (operator
    "::")
  .
  (symbol) @property)

(blank) @character.special

(pattern
  name: (symbol) @variable.parameter)

(pattern
  head: (symbol) @type)

; The function before an operator that applies it, as in f @ x or g /@ list.
(_
  (symbol) @function.call
  .
  (operator) @operator
  (#match? @operator "^(@|@@|@@@|/@|//@)$"))
