; The highlights of the small Fennel grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; A node special_form holds an anonymous node with the name of the form, so
; a pattern such as (special_form "fn") finds one form. The first symbol of
; a list is a function. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

; A comment of the documentation, as in ;;; Usage.
((comment) @comment.documentation
  (#match? @comment.documentation "^;;;"))

(string) @string

(escape_sequence) @string.escape

(number) @number

((number) @number.float
  (#match? @number.float "^[+-]?[0-9_]*([.]|[0-9_]+[eE])"))

(boolean) @boolean

(nil) @constant.builtin

(keyword) @string.special.symbol

(symbol) @variable

(field) @variable.member

(method) @function.method

(operator) @operator

; The rest of the parameters, as in [a ...].
(operator
  [
    "..."
    "$..."
  ]) @variable.builtin

; The operators that are names.
((symbol) @operator
  (#any-of? @operator
    "+" "-" "*" "/" "//" "%" "^" "=" "not=" "~=" "<" ">" "<=" ">=" "&" "&as"
    "|" "?"))

((symbol) @variable.builtin
  (#any-of? @variable.builtin "_G" "_ENV" "_VERSION" "arg" "self"))

; The arguments of a function literal, as in #(+ $1 $2).
((symbol) @variable.builtin
  (#match? @variable.builtin "^[$][0-9]*$"))

((symbol) @character.special
  (#eq? @character.special "_"))

[
  "#"
  "'"
  "`"
  ","
] @punctuation.special

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(special_form) @keyword

(special_form
  [
    "fn"
    "hashfn"
    "lambda"
    "macro"
    "macros"
    "partial"
    "λ"
  ]) @keyword.function

(special_form
  [
    "case"
    "case-try"
    "if"
    "match"
    "match-try"
    "unless"
    "when"
  ]) @keyword.conditional

(special_form
  [
    "accumulate"
    "collect"
    "each"
    "faccumulate"
    "fcollect"
    "for"
    "icollect"
    "while"
  ]) @keyword.repeat

(special_form
  [
    "import-macros"
    "include"
    "require-macros"
  ]) @keyword.import

(special_form
  [
    "-?>"
    "-?>>"
    "->"
    "->>"
    "and"
    "band"
    "bnot"
    "bor"
    "bxor"
    "length"
    "lshift"
    "not"
    "or"
    "rshift"
  ]) @keyword.operator

; The first symbol of a list is a function or a macro.
(list
  .
  (symbol) @function.call
  (#not-match? @function.call "^([-+*/%^=<>~|&?_]+|not=|[$][0-9]*)$"))

(list
  .
  (multi_symbol
    (field) @function.call
    .))

(list
  .
  (multi_symbol
    (method) @function.method.call
    .))

(list
  .
  (symbol) @function.builtin
  (#any-of? @function.builtin
    "assert" "collectgarbage" "dofile" "error" "getmetatable" "ipairs" "load"
    "loadfile" "loadstring" "next" "pairs" "pcall" "print" "rawequal"
    "rawget" "rawlen" "rawset" "select" "setfenv" "setmetatable" "tonumber"
    "tostring" "type" "unpack" "xpcall"))

((symbol) @keyword.import
  (#eq? @keyword.import "require"))

; The library before a dot, as in string.format.
(multi_symbol
  .
  (symbol) @module.builtin
  (#any-of? @module.builtin
    "bit" "coroutine" "debug" "io" "jit" "math" "os" "package" "string"
    "table" "utf8"))

; The name of a function, as in (fn add [a b]), (lambda M.add [a b]) or
; (macro unless2 [c]).
(list
  .
  (special_form
    [
      "fn"
      "lambda"
      "macro"
      "λ"
    ])
  .
  [
    (symbol) @function
    (multi_symbol
      (field) @function
      .)
    (multi_symbol
      (method) @function
      .)
  ])

; The parameters of a function, as in (fn [a b]) or (fn add [a b]).
(list
  .
  (special_form
    [
      "fn"
      "hashfn"
      "lambda"
      "macro"
      "λ"
    ])
  .
  [
    (symbol)
    (multi_symbol)
  ]?
  .
  (sequence
    (symbol) @variable.parameter
    (#not-any-of? @variable.parameter "&" "&as" "_")))
