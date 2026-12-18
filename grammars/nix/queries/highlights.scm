; The highlights of the small Nix grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of an
; expression from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "if")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

[
  (string)
  (indented_string)
] @string

(escape_sequence) @string.escape

(path) @string.special.path

(uri) @string.special.url

(number) @number

[
  (true)
  (false)
] @boolean

(null) @constant.builtin

[
  (operator)
  "="
  "?"
  "@"
] @operator

[
  ","
  ";"
  ":"
  "."
] @punctuation.delimiter

"..." @punctuation.special

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

; The ${ and the } of an interpolation.
(interpolation
  [
    "${"
    "}"
  ] @punctuation.special)

(identifier) @variable

(keyword) @keyword

(keyword
  [
    "else"
    "if"
    "then"
  ]) @keyword.conditional

(keyword
  "or") @keyword.operator

(keyword
  "assert") @keyword.debug

(inherit
  "inherit" @keyword.import)

(inherit
  (identifier) @property)

(field
  (identifier) @variable.member)

; The functions of builtins that a program can call with no prefix.
((identifier) @function.builtin
  (#any-of? @function.builtin
    "abort" "baseNameOf" "derivation" "dirOf" "fetchGit" "fetchTarball"
    "fetchurl" "import" "isNull" "map" "placeholder" "removeAttrs" "throw"
    "toString"))

((identifier) @variable.builtin
  (#eq? @variable.builtin "builtins"))

; The name of a binding, as in name = value; or a.b.c = value;.
((identifier) @property
  .
  "=")

((field
  (identifier) @property)
  .
  "=")

; The parameter of a function, as in x: x + 1 or args@{ a }:.
((identifier) @variable.parameter
  .
  [
    ":"
    "@"
  ])

("@"
  .
  (identifier) @variable.parameter
  .
  ":")

; The parameters of a function in braces, as in { a, b ? 1, ... }:.
((object
  (element
    .
    (identifier) @variable.parameter))
  .
  [
    ":"
    "@"
  ])
