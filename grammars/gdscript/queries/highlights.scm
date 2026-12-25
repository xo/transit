; The highlights of the small GDScript grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "func")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

; A documentation comment, as in ## The speed of the player.
((comment) @comment.documentation
  (#match? @comment.documentation "^##"))

(string) @string

(string_name) @string.special.symbol

[
  (node_path)
  (unique_name)
] @string.special.path

(escape_sequence) @string.escape

(number) @number

[
  (true)
  (false)
] @boolean

(null) @constant.builtin

(operator) @operator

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

; By the conventions of GDScript, a name that starts with a capital letter
; names a class, and a name in capitals names a constant.
((identifier) @type
  (#match? @type "^[A-Z]"))

((identifier) @constant
  (#match? @constant "^_*[A-Z][A-Z0-9_]*$"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "PI" "TAU" "INF" "NAN"))

(annotation) @attribute

(keyword) @keyword

(keyword
  "func") @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "elif"
    "else"
    "if"
    "match"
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
    "class"
    "class_name"
    "enum"
    "extends"
    "signal"
  ]) @keyword.type

(keyword
  [
    "const"
    "static"
    "var"
  ]) @keyword.modifier

(keyword
  [
    "await"
    "yield"
  ]) @keyword.coroutine

(keyword
  [
    "assert"
    "breakpoint"
  ]) @keyword.debug

(keyword
  [
    "and"
    "as"
    "in"
    "is"
    "not"
    "or"
  ]) @keyword.operator

(keyword
  [
    "self"
    "super"
  ]) @variable.builtin

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "abs" "absf" "absi" "ceil" "clamp" "clampf" "clampi" "cos" "deg_to_rad"
    "exp" "floor" "fmod" "get_stack" "instance_from_id"
    "is_equal_approx" "is_instance_of" "is_instance_valid" "is_nan" "len"
    "lerp" "lerp_angle" "lerpf" "load" "log" "max" "maxf" "maxi" "min"
    "minf" "mini" "move_toward" "posmod" "pow" "preload" "print"
    "print_debug" "print_rich" "printerr" "prints" "push_error"
    "push_warning" "rad_to_deg" "randf" "randf_range" "randi"
    "randi_range" "randomize" "range" "remap" "round" "roundi" "sign" "sin"
    "snapped" "sqrt" "tan" "type_string" "typeof" "weakref" "wrapf" "wrapi"))

; A call of a name that starts with a capital letter makes a value of a
; class, as in Vector2(0, 1).
((call
  name: (identifier) @constructor)
  (#match? @constructor "^[A-Z]"))

(member
  (identifier) @variable.member)

((member
  (identifier) @constant)
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

(member
  (call
    name: (identifier) @function.method.call))

; The types that start with a small letter.
((identifier) @type.builtin
  (#any-of? @type.builtin "bool" "float" "int" "void"))

((call
  name: (identifier) @type.builtin)
  (#any-of? @type.builtin "bool" "float" "int"))

((identifier) @type.builtin
  (#any-of? @type.builtin
    "Array" "Callable" "Dictionary" "NodePath" "Signal" "String"
    "StringName" "Variant"))

; The guard of a pattern, as in [var x, ..] when x > 1.
((identifier) @keyword.conditional
  (#eq? @keyword.conditional "when"))

; The name of a function, as in func _ready().
((keyword
  "func")
  .
  (call
    name: (identifier) @function))

; The name of a signal, as in signal hit or signal moved(to).
((keyword
  "signal")
  .
  [
    (identifier) @function
    (call
      name: (identifier) @function)
  ])

; The parameters of a function or a signal, as in func f(a, b := 1).
((keyword
  [
    "func"
    "signal"
  ])
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

; The parameters of a lambda, as in func(x): return x.
((keyword
  "func")
  .
  (list
    (element
      .
      (identifier) @variable.parameter)))

; The name of a class or an enum, as in class_name Player.
((keyword
  [
    "class"
    "class_name"
    "enum"
    "extends"
  ])
  .
  (identifier) @type)

; The name of a constant, as in const speed = 1.
((keyword
  "const")
  .
  (identifier) @constant)

; The accessors of a property, as in set(value): or get:.
((identifier) @keyword.function
  .
  ":"
  (#eq? @keyword.function "get"))

((call
  name: (identifier) @keyword.function
  (element
    .
    (identifier) @variable.parameter
    .))
  .
  ":"
  (#eq? @keyword.function "set"))
