; The highlights of the small OpenSCAD grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; definition from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "module")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(number) @number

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

(identifier) @variable

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "undef" "PI" "INF" "NAN"))

; A special variable, as in $fn or $children.
(special_variable) @variable.builtin

(keyword) @keyword

(keyword
  [
    "function"
    "module"
  ]) @keyword.function

(keyword
  [
    "else"
    "if"
  ]) @keyword.conditional

(keyword
  [
    "each"
    "for"
  ]) @keyword.repeat

(keyword
  [
    "assert"
    "echo"
  ]) @function.builtin

(include
  keyword: (keyword) @keyword.import)

(path) @string.special.path

(member
  (identifier) @property)

(call
  name: (identifier) @function.call)

; The modules and the functions that OpenSCAD provides.
(call
  name: (identifier) @function.builtin
  (#any-of? @function.builtin
    ; The shapes and the operations.
    "assign" "children" "circle" "color" "cube" "cylinder" "difference"
    "fill" "group" "hull" "import" "import_dxf" "import_stl"
    "intersection" "intersection_for" "linear_extrude" "minkowski" "mirror"
    "multmatrix" "offset" "parent_module" "polygon" "polyhedron"
    "projection" "render" "resize" "roof" "rotate" "rotate_extrude" "scale"
    "sphere" "square" "surface" "text" "translate" "union"
    ; The functions.
    "abs" "acos" "asin" "atan" "atan2" "ceil" "chr" "concat" "cos" "cross"
    "exp" "floor" "is_bool" "is_function" "is_list" "is_num" "is_object"
    "is_string" "is_undef" "len" "ln" "log" "lookup" "max" "min" "norm"
    "object" "ord" "pow" "rands" "round" "search" "sign" "sin" "sqrt" "str"
    "tan" "textmetrics" "fontmetrics" "version" "version_num"))

; The name of a module or a function, as in module box(size) { }.
((keyword
  [
    "function"
    "module"
  ])
  .
  (call
    name: (identifier) @function))

; The name of an argument or a parameter, as in cylinder(h = 10, r = 2).
(call
  (element
    .
    (identifier) @variable.parameter
    .
    (operator
      "=")))

; A parameter with no default value, as in module box(size) { }.
((keyword
  [
    "function"
    "module"
  ])
  .
  (call
    (element
      .
      (identifier) @variable.parameter .)))

; The parameters of a function literal, as in function (x) x * 2.
((keyword
  "function")
  .
  (list
    (element
      .
      (identifier) @variable.parameter)))

; The sign before a part, as in #cube(1); or !cube(1);, which changes how
; OpenSCAD shows the part.
(operator
  "#") @keyword.modifier

([
  ";"
  (block)
  (include)
]
  .
  (operator
    [
      "!"
      "%"
      "*"
    ]) @keyword.modifier)

(block
  (element
    .
    (operator
      [
        "!"
        "%"
        "*"
      ]) @keyword.modifier))

(source_file
  .
  (operator
    [
      "!"
      "%"
      "*"
    ]) @keyword.modifier)
