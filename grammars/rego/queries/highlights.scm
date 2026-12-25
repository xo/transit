; The highlights of the small Rego grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; rule from the order of the items. A node keyword holds an anonymous node
; with the name of the keyword, so a pattern such as (keyword "package")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

[
  (string)
  (raw_string)
  (template_string)
] @string

(escape_sequence) @string.escape

(number) @number

(boolean) @boolean

(null) @constant.builtin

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

(interpolation
  [
    "{"
    "}"
  ] @punctuation.special)

(identifier) @variable

((identifier) @variable.builtin
  (#any-of? @variable.builtin "input" "data" "_"))

(keyword) @keyword

(keyword
  [
    "import"
    "package"
  ]) @keyword.import

(keyword
  [
    "if"
    "else"
  ]) @keyword.conditional

(keyword
  [
    "every"
    "some"
  ]) @keyword.repeat

(keyword
  [
    "as"
    "in"
    "not"
    "with"
  ]) @keyword.operator

; The calls and the names after a dot.
(member
  (identifier) @property)

(call
  name: (identifier) @function.call)

; The functions of the language that have no dot in their name.
((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "abs" "all" "any" "array_concat" "ceil" "concat" "contains" "count"
    "endswith" "floor" "format_int" "indexof" "indexof_n" "intersection"
    "is_array" "is_boolean" "is_null" "is_number" "is_object" "is_set"
    "is_string" "lower" "max" "min" "object_get" "print" "product" "re_match"
    "replace" "round" "set" "sort" "split" "sprintf" "startswith" "substring"
    "sum" "to_number" "trace" "trim" "trim_left" "trim_prefix" "trim_right"
    "trim_space" "trim_suffix" "type_name" "union" "upper" "walk"))

(member
  (call
    name: (identifier) @function.method.call))

; The name of a package, as in package app.rbac.
((keyword
  [
    "package"
    "as"
  ])
  .
  (identifier) @module)

; The names that some and every declare, as in some x in xs.
((keyword
  [
    "every"
    "some"
  ])
  .
  (identifier) @variable.parameter)

; The name of a rule: after default, or before if, contains, :=, = or a body
; at the top of the text. A rule can have a key in brackets.
(source_file
  (identifier) @function
  .
  [
    (keyword
      [
        "if"
        "contains"
      ])
    (object)
  ])

(source_file
  (identifier) @function
  .
  (array)
  .
  [
    (keyword
      [
        "if"
        "contains"
      ])
    (object)
  ])

(source_file
  (identifier) @function
  .
  (operator) @operator
  (#any-of? @operator ":=" "="))

(source_file
  (keyword
    "default")
  .
  (identifier) @function)

; The name after contains is not the name of a rule, as in
; deny contains msg if { ... }.
(source_file
  (keyword
    "contains")
  .
  (identifier) @variable)

; A function that a rule makes, as in f(x) := y or f(x) if { ... }.
(source_file
  (call
    name: (identifier) @function)
  .
  [
    (keyword
      [
        "if"
        "contains"
      ])
    (object)
  ])

(source_file
  (call
    name: (identifier) @function)
  .
  (operator) @operator
  (#any-of? @operator ":=" "="))

; The key of an object, as in {name: 1}.
(object
  (element
    .
    (string) @property
    .
    ":"))
