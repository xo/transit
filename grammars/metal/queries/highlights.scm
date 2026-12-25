; The highlights of the small Metal grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "struct") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

[
  (string)
  (system_lib_string)
] @string

(escape_sequence) @string.escape

(char) @character

(number) @number

(operator) @operator

[
  "->"
  "->*"
  ".*"
] @operator

[
  ","
  ";"
  ":"
  "::"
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

[
  "[["
  "]]"
] @punctuation.special

(identifier) @variable

; A name in the style of a type is a type, as in Light, and a name in
; capitals is a constant or a macro.
((identifier) @type
  (#match? @type "^[A-Z][A-Z0-9_]*[a-z][A-Za-z0-9_]*$"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "NULL" "nullptr"))

((identifier) @variable.builtin
  (#eq? @variable.builtin "this"))

(keyword) @keyword

(keyword
  "return") @keyword.return

(keyword
  [
    "case"
    "default"
    "else"
    "if"
    "switch"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "do"
    "for"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "class"
    "enum"
    "namespace"
    "struct"
    "typedef"
    "typename"
    "union"
    "using"
  ]) @keyword.type

(keyword
  [
    "alignas"
    "const"
    "constexpr"
    "explicit"
    "extern"
    "friend"
    "inline"
    "mutable"
    "private"
    "protected"
    "public"
    "register"
    "static"
    "volatile"
  ]) @keyword.modifier

(keyword
  [
    "alignof"
    "const_cast"
    "decltype"
    "reinterpret_cast"
    "sizeof"
    "static_cast"
  ]) @keyword.operator

; The address spaces.
(keyword
  [
    "constant"
    "device"
    "object_data"
    "ray_data"
    "thread"
    "threadgroup"
    "threadgroup_imageblock"
  ]) @keyword.storage

; The qualifiers of an entry point, as in kernel void f().
(keyword
  [
    "fragment"
    "kernel"
    "vertex"
  ]) @keyword.function

[
  (preproc_directive)
  (preproc_define)
] @keyword.directive

(preproc_include
  (preproc_directive) @keyword.import)

(message) @string

(call
  name: (identifier) @function.call)

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.method.call))

; The scope of a qualified name, as in access::read.
(qualified_identifier
  scope: (namespace_identifier) @module)

; A value with a scope, as in access::read or filter::linear.
((qualified_identifier
  scope: (namespace_identifier) @module
  name: (identifier) @constant.builtin)
  (#any-of? @module
    "access" "address" "border_color" "compare_func" "component" "coord"
    "filter" "mag_filter" "mem_flags" "memory_order" "min_filter"
    "mip_filter" "primitive_topology" "r_address" "s_address" "t_address"
    "topology"))

; The built-in functions of Metal.
(call
  name: (identifier) @function.builtin
  (#any-of? @function.builtin
    "abs" "acos" "all" "any" "as_type" "asin" "atan" "atan2"
    "atomic_exchange_explicit" "atomic_fetch_add_explicit"
    "atomic_fetch_and_explicit" "atomic_fetch_max_explicit"
    "atomic_fetch_min_explicit" "atomic_fetch_or_explicit"
    "atomic_fetch_sub_explicit" "atomic_load_explicit"
    "atomic_store_explicit" "ceil" "clamp" "clz" "copysign" "cos" "cosh"
    "cross" "ctz" "determinant" "dfdx" "dfdy" "discard_fragment" "distance"
    "distance_squared" "dot" "exp" "exp2" "extract_bits" "fabs" "faceforward"
    "floor" "fma" "fmax" "fmin" "fmod" "fract" "fwidth" "insert_bits"
    "is_null_texture" "isinf" "isnan" "ldexp" "length" "length_squared" "log"
    "log10" "log2" "mad" "max" "min" "mix" "modf" "normalize" "popcount"
    "pow" "powr" "radians" "reflect" "refract" "reverse_bits" "rint" "round"
    "rsqrt" "saturate" "select" "sign" "simd_max" "simd_min" "simd_sum"
    "simdgroup_barrier" "sin" "sincos" "sinh" "smoothstep" "sqrt" "step"
    "tan" "tanh" "threadgroup_barrier" "transpose" "trunc"))

; The name of a function that a declaration or a definition makes, as in
; kernel void blur() or float f(int x). In a block, only a call with a block after it is a
; definition, because f(x); can be a statement.
(translation_unit
  (identifier)
  .
  (call
    name: (identifier) @function))

(element
  (identifier)
  .
  (call
    name: (identifier) @function)
  .
  (block))

; A definition whose type ends with an operator, as in device float *f() { }.
(translation_unit
  (operator)
  .
  (call
    name: (identifier) @function)
  .
  (block))

; The parameters of a function: the last name of a part between two commas,
; or the name before an attribute.
(translation_unit
  (identifier)
  .
  (call
    (element
      (identifier) @variable.parameter .)))

(translation_unit
  (identifier)
  .
  (call
    (element
      (identifier) @variable.parameter
      .
      (attribute))))

; The argument of a template in the parameters, as in
; array<Light, 3> lights, is a type.
(translation_unit
  (identifier)
  .
  (call
    (element
      (operator
        "<")
      .
      (identifier) @type)))

; The names of the basic types: the scalars, the vectors, such as float3 and
; packed_float3, the matrices, such as float4x4, and the opaque types, such
; as texture2d and sampler.
((identifier) @type.builtin
  (#match? @type.builtin
    "^((packed_)?(bool|char|uchar|short|ushort|int|uint|long|ulong|half|float|bfloat|double)([234](x[234])?)?|void|auto|signed|unsigned|u?int(8|16|32|64)_t|size_t|ptrdiff_t|atomic|atomic_(bool|int|uint|ulong|float)|sampler|(texture|depth)[0-9]d[a-z_]*|(texture|depth)cube(_array)?|texture_buffer|(simd_)?(quat|simd|vec|matrix)[a-z_]*|(primitive|instance)_acceleration_structure|acceleration_structure|intersector|intersection_result|intersection_function_table|visible_function_table|ray|mesh|mesh_grid_properties|patch_control_point|command_buffer|render_command|compute_command|imageblock)$"))

; A constructor, as in float3(1.0) or Light(p, 1.0).
(call
  name: (identifier) @constructor
  (#match? @constructor
    "^((bool|u?char|u?short|u?int|u?long|half|float)([234](x[234])?)?|[A-Z][A-Za-z0-9_]*[a-z][A-Za-z0-9_]*)$"))

; The name of a type after struct, class and other keywords, and the name of
; a namespace.
((keyword
  [
    "class"
    "enum"
    "struct"
    "typename"
    "union"
  ])
  .
  (identifier) @type)

((keyword
  "namespace")
  .
  (identifier) @module)

; The name of an attribute, as in [[position]] or [[buffer(0)]]. The
; attributes [[kernel]] and [[threadgroup(0)]] have the name of a keyword.
(attribute
  (element
    .
    [
      (identifier) @attribute
      (keyword) @attribute
      (call
        name: (identifier) @attribute)
    ]))

; The name of a macro, as in #define PI 3.14 or #define SQ(x) x * x.
((preproc_define)
  .
  (identifier) @constant)

((preproc_define)
  .
  (call
    name: (identifier) @function.macro))
