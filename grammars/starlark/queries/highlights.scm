; The highlights of the small Starlark grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "def")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(number) @number

[
  (true)
  (false)
] @boolean

(none) @constant.builtin

[
  (operator)
  "="
] @operator

[
  ","
  ":"
  ";"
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

; A name in capitals is a constant.
((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

(keyword) @keyword

(keyword
  [
    "def"
    "lambda"
  ]) @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "elif"
    "else"
    "if"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "for"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "and"
    "in"
    "is"
    "not"
    "or"
  ]) @keyword.operator

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "abs" "all" "any" "bool" "bytes" "dict" "dir" "enumerate" "fail" "float"
    "getattr" "hasattr" "hash" "int" "len" "list" "max" "min" "print"
    "range" "repr" "reversed" "set" "sorted" "str" "tuple" "type" "zip"
    "select" "glob" "depset" "struct" "provider" "rule" "aspect" "attr"
    "package" "exports_files" "workspace" "module" "bazel_dep"
    "use_extension" "use_repo" "register_toolchains"))

; A load of a file, as in load("//x:defs.bzl", "rule").
(call
  name: (identifier) @keyword.import
  (#eq? @keyword.import "load"))

(attribute
  (identifier) @variable.member)

(attribute
  (call
    name: (identifier) @function.method.call))

; The parameters of a function, as in def f(a, b=1, *args).
((keyword
  "def")
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

((keyword
  "def")
  .
  (call
    (element
      .
      (operator)
      .
      (identifier) @variable.parameter)))

; The parameters of a lambda, up to the colon.
((keyword
  "lambda")
  .
  (identifier) @variable.parameter)

; The name of a function, as in def f().
((keyword
  "def")
  .
  (call
    name: (identifier) @function))

; An argument by name, as in cc_library(name = "x").
(call
  (element
    .
    (identifier) @variable.parameter
    .
    "="))
