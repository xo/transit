; The highlights of the small jq grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; program from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "def")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(number) @number

(operator) @operator

(format) @function.macro

[
  ","
  ";"
  ":"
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
    "\\("
    ")"
  ] @punctuation.special)

(path) @variable.builtin

(field) @variable.member

(variable) @variable

((variable) @variable.builtin
  (#any-of? @variable.builtin
    "$ARGS" "$ENV" "$__loc__" "$__prog_args"))

(module) @module

; A name with no $ is a function.
(identifier) @function.call

((identifier) @function.builtin
  (#any-of? @function.builtin
    "abs" "acos" "acosh" "add" "all" "any" "arrays" "ascii"
    "ascii_downcase" "ascii_upcase" "asin" "asinh" "atan" "atan2" "atanh"
    "booleans" "bsearch" "builtins" "capture" "cbrt" "ceil" "combinations"
    "contains" "cos" "cosh" "debug" "del" "delpaths" "empty" "endswith"
    "env" "error" "exp" "exp10" "exp2" "explode" "fabs" "finites" "first"
    "flatten" "floor" "format" "from_entries" "fromdate"
    "fromdateiso8601" "fromjson" "fromstream" "get_search_list" "getpath"
    "gmtime" "group_by" "gsub" "halt" "halt_error" "has" "have_decnum"
    "have_literal_numbers" "implode" "in" "index" "indices" "infinite"
    "input" "input_filename" "input_line_number" "inputs" "inside"
    "isempty" "isinfinite" "isnan" "isnormal" "isvalid" "iterables" "join"
    "keys" "keys_unsorted" "last" "leaf_paths" "length" "limit"
    "localtime" "log" "log10" "log2" "ltrim" "ltrimstr" "map" "map_values"
    "match" "max" "max_by" "min" "min_by" "mktime" "modulemeta" "nan"
    "normals" "not" "now" "nth" "nulls" "numbers" "objects" "path" "paths"
    "pick" "pow" "range" "recurse" "repeat" "reverse" "rindex" "round"
    "rtrim" "rtrimstr" "scalars" "scan" "select" "setpath" "sin" "sinh"
    "skip" "sort" "sort_by" "split" "splits" "sqrt" "startswith" "stderr"
    "strflocaltime" "strftime" "strings" "strptime" "sub" "tan" "tanh"
    "test" "to_entries" "toarray" "todate" "todateiso8601" "tojson"
    "tonumber" "tostream" "tostring" "transpose" "trim" "trimstr" "trunc"
    "truncate_stream" "type" "unique" "unique_by" "until" "utf8bytelength"
    "values" "walk" "while" "with_entries"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#eq? @constant.builtin "null"))

(keyword) @keyword

(keyword
  [
    "elif"
    "else"
    "end"
    "if"
    "then"
  ]) @keyword.conditional

(keyword
  [
    "foreach"
    "reduce"
  ]) @keyword.repeat

(keyword
  [
    "catch"
    "try"
  ]) @keyword.exception

(keyword
  [
    "import"
    "include"
  ]) @keyword.import

(keyword
  [
    "and"
    "or"
  ]) @keyword.operator

(keyword
  "def") @keyword.function

; The name of a function that def makes, as in def f: or def f(g; $x):.
((keyword
  "def")
  .
  [
    (identifier) @function
    (call
      name: (identifier) @function)
  ])

; The parameters of a function.
((keyword
  "def")
  .
  (call
    (element
      .
      [
        (identifier)
        (variable)
      ] @variable.parameter .)))

; The name of a module, as in import "a" as lib;.
((keyword
  "as")
  .
  (identifier) @module)

; A key of an object, as in {name: .a}, {"a b": 1} or {if: 1}.
(object
  (element
    .
    [
      (identifier)
      (keyword)
      (string)
    ] @property
    .
    ":"))

; A key with no value, as in {name, id}.
(object
  (element
    .
    (identifier) @property .))
