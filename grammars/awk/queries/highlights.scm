; The highlights of the small grammar of Awk. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; function from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as
; (keyword "function") finds one keyword. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(regex) @string.regex

(number) @number

(operator) @operator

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

(field) @variable.builtin

; The variables that awk sets.
((identifier) @variable.builtin
  (#any-of? @variable.builtin
    "ARGC" "ARGV" "CONVFMT" "ENVIRON" "FILENAME" "FNR" "FS" "NF" "NR" "OFMT"
    "OFS" "ORS" "RLENGTH" "RS" "RSTART" "SUBSEP" "ARGIND" "BINMODE" "ERRNO"
    "FIELDWIDTHS" "FPAT" "IGNORECASE" "LINT" "PROCINFO" "RT" "TEXTDOMAIN"))

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "atan2" "close" "cos" "exp" "fflush" "gensub" "gsub" "index" "int"
    "length" "log" "match" "mktime" "rand" "sin" "split" "sprintf" "sqrt"
    "srand" "strftime" "sub" "substr" "system" "systime" "tolower"
    "toupper" "asort" "asorti" "patsplit" "strtonum"))

((identifier) @function.builtin
  (#eq? @function.builtin "length"))

(keyword) @keyword

(keyword
  [
    "BEGIN"
    "END"
    "BEGINFILE"
    "ENDFILE"
  ]) @label

(keyword
  [
    "function"
    "func"
  ]) @keyword.function

(keyword
  [
    "if"
    "else"
    "switch"
    "case"
    "default"
  ]) @keyword.conditional

(keyword
  [
    "while"
    "for"
    "do"
    "break"
    "continue"
  ]) @keyword.repeat

(keyword
  [
    "return"
    "exit"
  ]) @keyword.return

(keyword
  [
    "print"
    "printf"
    "getline"
  ]) @function.builtin

(keyword
  "in") @keyword.operator

; The name of a function and its parameters, as in function max(a, b).
((keyword
  [
    "function"
    "func"
  ])
  .
  (call
    name: (identifier) @function))

((keyword
  [
    "function"
    "func"
  ])
  .
  (call
    name: (_)
    (identifier) @variable.parameter))
