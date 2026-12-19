; The highlights of the small Emacs Lisp grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; A node special_form holds an anonymous node with the name of the form, so
; a pattern such as (special_form "defun") finds one form. The first symbol
; of a list is a function. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(character) @character

(number) @number

[
  (nil)
  (t)
] @constant.builtin

(keyword) @string.special.symbol

(symbol) @variable

(label) @label

[
  "'"
  "`"
  ","
  ",@"
  "#'"
] @punctuation.special

[
  "("
  ")"
  "["
  "]"
  "#s("
  "#["
  "#^["
] @punctuation.bracket

(special_form) @keyword

(special_form
  [
    "cl-defmacro"
    "cl-defmethod"
    "cl-defun"
    "cl-flet"
    "cl-labels"
    "defalias"
    "defmacro"
    "defsubst"
    "defun"
    "function"
    "lambda"
  ]) @keyword.function

(special_form
  [
    "cl-case"
    "cond"
    "if"
    "if-let"
    "if-let*"
    "pcase"
    "unless"
    "when"
    "when-let"
    "when-let*"
  ]) @keyword.conditional

(special_form
  [
    "cl-loop"
    "dolist"
    "dotimes"
    "while"
  ]) @keyword.repeat

(special_form
  [
    "catch"
    "condition-case"
    "ignore-errors"
    "throw"
    "unwind-protect"
  ]) @keyword.exception

(special_form
  [
    "provide"
    "require"
    "use-package"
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
    "add-hook" "append" "apply" "assoc" "buffer-string" "car" "cdr" "concat"
    "cons" "current-buffer" "error" "format" "funcall" "global-set-key"
    "goto-char" "insert" "kbd" "length" "list" "mapcar" "member" "message"
    "not" "nth" "null" "point" "point-max" "point-min" "reverse" "user-error"))

; The name of a function or a macro, as in (defun f (x) ...).
(list
  .
  (special_form
    [
      "cl-defmacro"
      "cl-defmethod"
      "cl-defun"
      "defalias"
      "defmacro"
      "defsubst"
      "defun"
    ])
  .
  (symbol) @function)

(list
  .
  (special_form
    "defalias")
  .
  (quote
    (symbol) @function))

; The parameters of a function, as in (defun f (a &optional b) ...) or
; (lambda (x) ...).
(list
  .
  (special_form
    [
      "cl-defmacro"
      "cl-defun"
      "defmacro"
      "defsubst"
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

; A keyword of an argument list, as in &optional or &rest.
((symbol) @keyword.modifier
  (#match? @keyword.modifier "^&"))

; The name of a variable, as in (defvar my-x 1).
(list
  .
  (special_form
    [
      "defconst"
      "defcustom"
      "defface"
      "defgroup"
      "defvar"
      "defvar-local"
    ])
  .
  (symbol) @variable.global)

; The name of a mode, as in (define-minor-mode my-mode ...).
(list
  .
  (special_form
    [
      "define-derived-mode"
      "define-globalized-minor-mode"
      "define-minor-mode"
    ])
  .
  (symbol) @function)

; The name of a package, as in (require 'cl-lib) or (use-package magit).
(list
  .
  (special_form
    [
      "provide"
      "require"
    ])
  .
  (quote
    (symbol) @module))

(list
  .
  (special_form
    "use-package")
  .
  (symbol) @module)
