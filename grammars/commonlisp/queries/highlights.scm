; The highlights of the small Common Lisp grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; A node special_form holds an anonymous node with the name of the form, so
; a pattern such as (special_form "defun") finds one form. The first symbol
; of a list is a function. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(string) @string

(pathname) @string.special.path

(escape_sequence) @string.escape

(character) @character

[
  (number)
  (bit_vector)
] @number

[
  (nil)
  (t)
] @constant.builtin

(keyword) @string.special.symbol

(symbol) @variable

; A special variable, as in *standard-output*, or a constant, as in +max+.
((symbol) @variable.global
  (#match? @variable.global "^\\*.+\\*$"))

((symbol) @constant
  (#match? @constant "^\\+.+\\+$"))

(label) @label

[
  "'"
  "`"
  ","
  ",@"
  ",."
  "#'"
  "#."
] @punctuation.special

(feature
  [
    "#+"
    "#-"
  ] @keyword.directive)

[
  "("
  ")"
  "#("
] @punctuation.bracket

(special_form) @keyword

(special_form
  [
    "defgeneric"
    "define-modify-macro"
    "defmacro"
    "defmethod"
    "defun"
    "flet"
    "function"
    "labels"
    "lambda"
    "macrolet"
  ]) @keyword.function

(special_form
  [
    "case"
    "ccase"
    "cond"
    "ctypecase"
    "ecase"
    "etypecase"
    "if"
    "typecase"
    "unless"
    "when"
  ]) @keyword.conditional

(special_form
  [
    "do"
    "do*"
    "dolist"
    "dotimes"
    "loop"
  ]) @keyword.repeat

(special_form
  [
    "return"
    "return-from"
  ]) @keyword.return

(special_form
  [
    "catch"
    "handler-bind"
    "handler-case"
    "ignore-errors"
    "restart-case"
    "throw"
    "unwind-protect"
  ]) @keyword.exception

(special_form
  [
    "defpackage"
    "in-package"
  ]) @keyword.import

(special_form
  [
    "and"
    "or"
  ]) @keyword.operator

; The first symbol of a list is a function or a macro.
(list
  .
  (symbol) @function.call)

(list
  .
  (symbol) @function.builtin
  (#any-of? @function.builtin
    "append" "apply" "aref" "assoc" "car" "cdr" "cadr" "cons" "error"
    "first" "format" "funcall" "gethash" "length" "list" "make-hash-table"
    "make-instance" "mapc" "mapcar" "member" "not" "nth" "null" "princ"
    "print" "reduce" "remove" "rest" "reverse" "second" "sort" "subseq"
    "values" "vector"))

; The name of a function or a macro, as in (defun f (x) ...).
(list
  .
  (special_form
    [
      "defgeneric"
      "defmacro"
      "defmethod"
      "defun"
    ])
  .
  (symbol) @function)

; The parameters of a function, as in (defun f (a &optional b) ...) or
; (lambda (x) ...).
(list
  .
  (special_form
    [
      "defmacro"
      "defmethod"
      "defun"
    ])
  .
  (symbol)
  .
  (list
    (symbol) @variable.parameter))

(list
  .
  (special_form
    "lambda")
  .
  (list
    (symbol) @variable.parameter))

; A lambda list keyword, as in &optional or &key.
((symbol) @keyword.modifier
  (#match? @keyword.modifier "^&"))

; The name of a variable or a constant, as in (defvar *x* 1).
(list
  .
  (special_form
    [
      "defconstant"
      "defparameter"
      "defvar"
    ])
  .
  (symbol) @variable.global)

; The name of a type, as in (defclass point () ...).
(list
  .
  (special_form
    [
      "defclass"
      "define-condition"
      "defstruct"
      "deftype"
    ])
  .
  (symbol) @type)
