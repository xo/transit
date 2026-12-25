; The highlights of the small OpenCL grammar. xo wrote this file (D145). It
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

"->" @operator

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

; A name in capitals is a constant or a macro.
((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

; A name in the style of a type, such as Particle or particle_t.
((identifier) @type
  (#match? @type "^([A-Z][A-Z0-9_]*[a-z][A-Za-z0-9_]*|[a-z][a-z0-9_]*_t)$"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @variable.builtin
  (#eq? @variable.builtin "this"))

; The vector types, such as float4, and the types of the images, the
; samplers, the events and the atomic objects.
((identifier) @type.builtin
  (#match? @type.builtin
    "^((u?(char|short|int|long)|float|double|half|bool)(2|3|4|8|16)|u?int(8|16|32|64|ptr|max)_t|ptrdiff_t|image(1d|2d|3d)(_array|_buffer)?(_msaa)?(_depth)?_t|image2d_array(_msaa)?(_depth)?_t|(sampler|event|clk_event|queue|ndrange|reserve_id|cl_mem_fence_flags|memory_(order|scope)|kernel_enqueue_flags|clk_profiling_info)(_t)?|atomic_(flag|u?int|u?long|float|double|half|u?intptr_t|size_t|ptrdiff_t)|intel_sub_group_[a-z0-9_]+_t)$"))

; The constants of OpenCL, such as CLK_LOCAL_MEM_FENCE and M_PI_F.
((identifier) @constant.builtin
  (#match? @constant.builtin
    "^(NULL|nullptr|CLK_[A-Z0-9_]+|M_[A-Z0-9_]+|(FLT|DBL|HALF|CHAR|SCHAR|UCHAR|SHRT|USHRT|INT|UINT|LONG|ULONG)_[A-Z0-9_]+|MAXFLOAT|HUGE_VALF?|INFINITY|NAN|memory_(order|scope)_[a-z_]+|__[A-Z_]+__|__opencl_c_[a-z0-9_]+|cl_(khr|ext|intel|amd|nv|arm|qcom|img)_[a-z0-9_]+)$"))

(primitive_type) @type.builtin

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
    "goto"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "class"
    "concept"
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
    "_Alignas"
    "_Atomic"
    "_Noreturn"
    "alignas"
    "const"
    "constexpr"
    "explicit"
    "extern"
    "friend"
    "inline"
    "mutable"
    "noexcept"
    "protected"
    "public"
    "register"
    "restrict"
    "static"
    "virtual"
    "volatile"
  ]) @keyword.modifier

(keyword
  [
    "__addrspace_cast"
    "_Alignof"
    "addrspace_cast"
    "alignof"
    "const_cast"
    "decltype"
    "delete"
    "new"
    "reinterpret_cast"
    "sizeof"
    "static_cast"
    "typeof"
    "vec_step"
  ]) @keyword.operator

; The address spaces, the access qualifiers and the qualifier of a kernel.
(keyword
  [
    "__constant"
    "__generic"
    "__global"
    "__kernel"
    "__local"
    "__private"
    "__read_only"
    "__read_write"
    "__write_only"
    "constant"
    "generic"
    "global"
    "kernel"
    "local"
    "pipe"
    "private"
    "read_only"
    "read_write"
    "write_only"
  ]) @keyword.storage

[
  (preproc_directive)
  (preproc_define)
] @keyword.directive

(preproc_include
  (preproc_directive) @keyword.import)

(message) @string

(call
  name: (identifier) @function.call)

; The built-in functions of a work-item, of the synchronization, of the
; images, of the vectors and of the conversions.
(call
  name: (identifier) @function.builtin
  (#match? @function.builtin
    "^(get_(work_dim|(global|local|enqueued_local|enqueued_num|num|max|group|sub_group|image|fence|pipe|default|kernel|event|profiling)[a-z0-9_]*)|(sub_group|work_group|atomic|atom)_[a-z0-9_]+|(async_work_group|wait_group|prefetch)[a-z0-9_]*|barrier|(read_|write_)?mem_fence|(read|write)_(image|pipe|imageu?i?f?h?)[a-z]*|(convert|as)_[a-z]+[0-9a-z_]*|v(load|store)a?(_half)?(2|3|4|8|16)?(_rt[ezpn])?|shuffle2?|printf|ndrange_[123]D|enqueue_(kernel|marker)|(create_user|retain|release|is_valid|set_user|capture)_?event[a-z_]*|(reserve|commit)_(read|write)_pipe|to_(global|local|private)|(native|half)_[a-z0-9]+|(intel|cl)_[a-z0-9_]+)$"))

; The built-in functions of mathematics, of integers, of geometry and of
; relations.
(call
  name: (identifier) @function.builtin
  (#any-of? @function.builtin
    "abs" "abs_diff" "acos" "acosh" "acospi" "add_sat" "all" "any" "asin"
    "asinh" "asinpi" "atan" "atan2" "atan2pi" "atanh" "atanpi" "bitselect"
    "cbrt" "ceil" "clamp" "clz" "copysign" "cos" "cosh" "cospi" "cross" "ctz"
    "degrees" "distance" "dot" "erf" "erfc" "exp" "exp10" "exp2" "expm1"
    "fabs" "fast_distance" "fast_length" "fast_normalize" "fdim" "floor"
    "fma" "fmax" "fmin" "fmod" "fract" "frexp" "hadd" "hypot" "ilogb"
    "isequal" "isfinite" "isgreater" "isgreaterequal" "isinf" "isless"
    "islessequal" "islessgreater" "isnan" "isnormal" "isnotequal" "isordered"
    "isunordered" "ldexp" "length" "lgamma" "lgamma_r" "log" "log10" "log1p"
    "log2" "logb" "mad" "mad24" "mad_hi" "mad_sat" "max" "maxmag" "min"
    "minmag" "mix" "modf" "mul24" "mul_hi" "nan" "nextafter" "normalize"
    "popcount" "pow" "pown" "powr" "radians" "remainder" "remquo" "rhadd"
    "rint" "rootn" "rotate" "round" "rsqrt" "select" "sign" "signbit" "sin"
    "sincos" "sinh" "sinpi" "smoothstep" "sqrt" "step" "sub_sat" "tan" "tanh"
    "tanpi" "tgamma" "trunc" "upsample"))

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.method.call))

; The scope of a qualified name, as in util::sum().
(qualified_identifier
  scope: (namespace_identifier) @module)

; The name of a macro, as in #define N 10 or #define F(x) x.
((preproc_define)
  .
  (identifier) @constant)

((preproc_define)
  .
  (call
    name: (identifier) @function.macro))

; The name of a function that a declaration or a definition makes, as in
; __kernel void add() or float4 f().
((primitive_type)
  .
  (call
    name: (identifier) @function))

; In a block, only a call with a block after it is a definition, because
; f(x); can be a statement.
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

; A definition whose type ends with an operator, as in float *f() { }.
(translation_unit
  (operator)
  .
  (call
    name: (identifier) @function)
  .
  (block))

; The parameters of a function: the last name of a part between two commas.
(translation_unit
  (primitive_type)
  .
  (call
    (element
      (identifier) @variable.parameter .)))

(translation_unit
  (identifier)
  .
  (call
    (element
      (identifier) @variable.parameter .)))

; A constructor of a vector in C++ for OpenCL, as in float4(1.0f).
(call
  name: (identifier) @constructor
  (#match? @constructor
    "^(u?(char|short|int|long)|float|double|half)(2|3|4|8|16)$"))

; The name of a type after struct, class and other keywords, and the name
; of a namespace.
((keyword
  [
    "class"
    "concept"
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

; An attribute, as in __attribute__((reqd_work_group_size(8, 8, 1))).
((keyword
  "__attribute__") @attribute
  .
  (list
    (element
      (list
        (element
          .
          [
            (identifier) @attribute
            (call
              name: (identifier) @attribute)
          ])))))

(attribute
  (element
    .
    [
      (identifier) @attribute
      (call
        name: (identifier) @attribute)
      (qualified_identifier
        name: [
          (identifier) @attribute
          (call
            name: (identifier) @attribute)
        ])
    ]))

; The label after goto.
((keyword
  "goto")
  .
  (identifier) @label)
