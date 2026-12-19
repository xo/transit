; The highlights of the small Scheme grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; A node special_form holds an anonymous node with the name of the form, so
; a pattern such as (special_form "define") finds one form. The first symbol
; of a list is a function. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(directive) @keyword.directive

(string) @string

(escape_sequence) @string.escape

(regex) @string.regexp

(character) @character

(number) @number

(boolean) @boolean

(keyword) @string.special.symbol

(symbol) @variable

[
  "'"
  "`"
  ","
  ",@"
  "#'"
  "#`"
  "#,"
  "#,@"
] @punctuation.special

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
  "#("
] @punctuation.bracket

; #; and the form that it discards. The nodes in the form keep their colors.
(datum_comment) @comment

(special_form) @keyword

(special_form
  [
    "case-lambda"
    "define"
    "define-record-type"
    "define-struct"
    "define-syntax"
    "define-syntax-rule"
    "define-values"
    "define/contract"
    "lambda"
    "struct"
    "λ"
  ]) @keyword.function

(special_form
  [
    "case"
    "cond"
    "else"
    "if"
    "match"
    "unless"
    "when"
  ]) @keyword.conditional

(special_form
  [
    "do"
    "for"
    "for*"
    "for*/list"
    "for/and"
    "for/fold"
    "for/hash"
    "for/list"
    "for/or"
    "for/sum"
    "for/vector"
  ]) @keyword.repeat

(special_form
  [
    "guard"
    "with-handlers"
  ]) @keyword.exception

(special_form
  [
    "define-library"
    "export"
    "import"
    "include"
    "library"
    "module"
    "module+"
    "provide"
    "require"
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
    "append" "apply" "assoc" "assq" "car" "cdr" "cadr" "cddr" "cons"
    "display" "eq?" "equal?" "eqv?" "error" "filter" "fold" "foldl" "foldr"
    "for-each" "format" "hash-ref" "hash-set!" "length" "list" "list-ref"
    "map" "member" "newline" "not" "null?" "pair?" "printf" "raise" "reverse"
    "string-append" "string-length" "substring" "vector" "vector-ref"
    "vector-set!" "write"))

; The name after define, as in (define x 1).
(list
  .
  (special_form
    [
      "define"
      "define-syntax"
      "define-values"
    ])
  .
  (symbol) @variable)

; The name of a function, as in (define (f a b) ...).
(list
  .
  (special_form
    [
      "define"
      "define/contract"
    ])
  .
  (list
    .
    (symbol) @function))

; The parameters of a function, as in (define (f a b) ...).
(list
  .
  (special_form
    [
      "define"
      "define/contract"
    ])
  .
  (list
    .
    (symbol)
    (symbol) @variable.parameter))

; The parameters of a lambda, as in (lambda (a b) ...).
(list
  .
  (special_form
    [
      "lambda"
      "λ"
    ])
  .
  (list
    (symbol) @variable.parameter))

; The name of a type, as in (struct point (x y)).
(list
  .
  (special_form
    [
      "define-record-type"
      "define-struct"
      "struct"
    ])
  .
  (symbol) @type)

; The name of a named let, as in (let loop ((i 0)) ...).
(list
  .
  (special_form
    "let")
  .
  (symbol) @function)
