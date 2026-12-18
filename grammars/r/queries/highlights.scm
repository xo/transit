; The highlights of the small R grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of an
; expression from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as
; (keyword "function") finds one keyword. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

; A comment of roxygen, as in #' @param x a number.
((comment) @comment.documentation
  (#match? @comment.documentation "^#'"))

(string) @string

(escape_sequence) @string.escape

(number) @number

[
  (true)
  (false)
] @boolean

[
  (null)
  (na)
  (inf)
  (nan)
] @constant.builtin

[
  (operator)
  "="
  "<-"
  "<<-"
  "->"
  "->>"
  "$"
  "@"
  "::"
  ":::"
] @operator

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
] @punctuation.bracket

(identifier) @variable

(keyword) @keyword

(keyword
  [
    "function"
    "\\"
  ]) @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "else"
    "if"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "for"
    "next"
    "repeat"
    "while"
  ]) @keyword.repeat

(keyword
  "in") @keyword.operator

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "c" "cat" "data.frame" "factor" "is.na" "is.null" "lapply" "length"
    "library" "list" "matrix" "names" "paste" "paste0" "print" "rep"
    "require" "sapply" "seq" "seq_along" "seq_len" "source" "stop" "sum"
    "vapply" "vector" "warning"))

; The package of a name, as in stats::sd.
(namespace
  namespace: (identifier) @module)

; The package that library or require loads. The pattern captures the name
; of the function too, because the last capture of a node counts.
((call
  name: (identifier) @function.builtin
  (element
    .
    (identifier) @module .))
  (#any-of? @function.builtin "library" "require" "requireNamespace"))

; A field after $ or a slot after @, as in x$name or x@slot.
([
  "$"
  "@"
]
  .
  (identifier) @variable.member)

; The parameters of a function, as in function(x, y = 2) or \(x).
((keyword
  [
    "function"
    "\\"
  ])
  .
  (list
    (element
      .
      (identifier) @variable.parameter)))

; The name of a function, as in f <- function(x) or f <- \(x).
((identifier) @function
  .
  [
    "<-"
    "<<-"
    "="
  ]
  .
  (keyword
    [
      "function"
      "\\"
    ]))

; An argument with a name, as in f(x, na.rm = TRUE).
(call
  (element
    .
    (identifier) @variable.parameter
    .
    "="))
