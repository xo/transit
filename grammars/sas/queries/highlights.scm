; The highlights of the small SAS grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; A statement of the grammar is a list of items, so the patterns find the
; parts of a statement from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "set") finds one keyword. SAS does not use the case of a name, so
; the patterns that compare a name use a regular expression with (?i). When
; two patterns capture one node, the last one counts, so a pattern for a
; place comes after the pattern for the node.

[
  (comment)
  (statement_comment)
] @comment

(string) @string

(suffix) @string.special

(data_lines) @string

[
  (date)
  (format)
] @string.special

(number) @number

(operator) @operator

[
  ","
  ";"
  ":"
  "."
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(identifier) @variable

(name_literal) @variable

; The automatic variables of a data step.
((identifier) @variable.builtin
  (#match? @variable.builtin "^(?i)_(n|error|all|character|numeric|null|infile|temporary)_$"))

(macro_variable) @constant.macro

(qualified_name
  qualifier: (identifier) @module)

(qualified_name
  name: (identifier) @type)

; The variables first.id and last.id of a data step.
((qualified_name
  qualifier: (identifier) @variable.builtin
  name: (identifier) @variable)
  (#match? @variable.builtin "^(?i)(first|last)$"))

(format
  [
    (identifier)
    "."
  ] @string.special)

(keyword) @keyword

(keyword
  [
    "if"
    "then"
    "else"
    "select"
    "when"
    "otherwise"
  ]) @keyword.conditional

(keyword
  [
    "do"
    "to"
    "until"
    "while"
    "leave"
  ]) @keyword.repeat

(keyword
  [
    "and"
    "eq"
    "ge"
    "gt"
    "in"
    "le"
    "lt"
    "ne"
    "not"
    "notin"
    "or"
  ]) @keyword.operator

(keyword
  [
    "return"
    "stop"
    "abort"
  ]) @keyword.return

; A name that is an option or a parameter, as in data=work.a or in
; %report(n=5).
(proc_step
  (identifier) @property
  .
  (operator) @operator
  (#eq? @operator "="))

(proc_sql
  (identifier) @property
  .
  (operator) @operator
  (#eq? @operator "="))

(list
  (element
    .
    (identifier) @property
    .
    (operator) @operator)
  (#eq? @operator "="))

(macro_call
  (element
    .
    (identifier) @property
    .
    (operator) @operator)
  (#eq? @operator "="))

; The name of a procedure, as in proc means.
(proc_step
  .
  (keyword)
  .
  (identifier) @function.builtin)

(proc_sql
  name: (identifier) @function.builtin)

; The name of a data set that a data step makes, as in data sales.
(data_step
  .
  (keyword)
  .
  (identifier) @type)

((data_step
  .
  (keyword)
  .
  (identifier) @variable.builtin)
  (#match? @variable.builtin "^(?i)_null_$"))

; The name of a data set after set, merge, update or modify.
(statement
  .
  (keyword
    [
      "set"
      "merge"
      "update"
      "modify"
    ])
  .
  (identifier) @type)

; A name at the start of a statement with another name after it is the word
; of a statement, as in scatter x=height y=weight.
(statement
  .
  (identifier) @keyword
  .
  (identifier))

; A variable with the name of a statement, as in label = "a".
(statement
  .
  (keyword) @variable
  .
  (operator) @operator
  (#eq? @operator "="))

(call
  name: (identifier) @function.call)

; A data set with options, as in sales(obs=10).
(call
  name: (identifier) @type
  .
  (element
    .
    (identifier)
    .
    (operator) @operator)
  (#eq? @operator "="))

(call
  (element
    .
    (identifier) @property
    .
    (operator) @operator)
  (#eq? @operator "="))

; The routine after call, as in call symputx("n", 1).
(statement
  (keyword
    "call")
  .
  (call
    name: (identifier) @function.builtin))

; A macro, and the words of the macro language.
(macro) @function.macro

((macro) @keyword.directive
  (#match? @keyword.directive "^(?i)%(abort|by|copy|display|do|else|end|global|goto|if|include|inc|input|let|local|macro|mend|put|return|symdel|syscall|sysexec|sysmacdelete|then|to|until|while|window)$"))

((macro) @function.builtin
  (#match? @function.builtin "^(?i)%(n?r?bquote|eval|index|length|nrquote|nrstr|q?scan|q?substr|q?sysfunc|q?upcase|quote|str|superq|symexist|symglobl|symlocal|sysevalf|sysget|sysmacexec|sysmacexist|sysprod|unquote)$"))

; The name of a macro and its parameters, as in %macro report(ds, n=10), and
; the name after %mend.
(statement
  .
  (macro
    [
      "%macro"
      "%mend"
    ])
  .
  (identifier) @function.macro)

(statement
  .
  (macro
    "%macro")
  .
  (call
    name: (identifier) @function.macro))

(statement
  .
  (macro
    "%macro")
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))
