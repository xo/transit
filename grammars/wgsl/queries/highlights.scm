; The highlights of the small WGSL grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "struct") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

[
  (comment)
  (block_comment)
] @comment

(string) @string

(number) @number

(operator) @operator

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
  (preproc_directive)
  (preproc_value)
] @keyword.directive

(identifier) @variable

(keyword) @keyword

(keyword
  "return") @keyword.return

(keyword
  "fn") @keyword.function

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
    "continuing"
    "for"
    "loop"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "alias"
    "struct"
  ]) @keyword.type

(keyword
  "discard") @keyword.exception

(keyword
  [
    "diagnostic"
    "enable"
    "requires"
  ]) @keyword.directive

; The type after a colon or an arrow, as in p: Light or -> Light.
(":"
  .
  (identifier) @type)

((operator
  "->")
  .
  (identifier) @type)

; The name of a type after struct or alias.
((keyword
  [
    "alias"
    "struct"
  ])
  .
  (identifier) @type)

; The members of a struct, and the parameters of a function.
((keyword
  "struct")
  .
  (identifier)
  .
  (block
    (element
      (identifier) @property
      .
      ":")))

((keyword
  "fn")
  .
  (call
    (element
      (identifier) @variable.parameter
      .
      ":")))

(call
  name: (identifier) @function.call)

(member
  (identifier) @property)

; The name of an attribute, as in @location(0), and a name in its arguments,
; as in @builtin(position).
(attribute
  "@" @attribute
  name: (identifier) @attribute)

(attribute
  (element
    .
    (identifier) @constant.builtin .))

; The scope of a name, as in mesh::View.
((identifier) @module
  .
  "::")

; A name in the style of a type is a type, as in Light, and a name in
; capitals is a constant.
((identifier) @type
  (#match? @type "^[A-Z][A-Z0-9_]*[a-z][A-Za-z0-9_]*$"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

; The scalar types, the vectors, the matrices, and the opaque types, such as
; texture_2d and sampler.
((identifier) @type.builtin
  (#match? @type.builtin
    "^(bool|[iuf]32|f16|[iu]64|f64|vec[234][iufh]?|mat[234]x[234][fh]?|array|atomic|ptr|binding_array|sampler|sampler_comparison|texture_[a-z0-9_]+|acceleration_structure|ray_query)$"))

; The address space and the access mode, as in var<storage, read_write>.
((operator
  "<")
  .
  (identifier) @keyword.modifier
  (#any-of? @keyword.modifier
    "function" "handle" "private" "push_constant" "storage" "uniform"
    "workgroup"))

(","
  .
  (identifier) @keyword.modifier
  (#any-of? @keyword.modifier "read" "read_write" "write"))

(element
  .
  (identifier) @keyword.modifier
  .
  (operator)
  (#any-of? @keyword.modifier "read" "read_write" "write"))

; The format of a storage texture, as in texture_storage_2d<rgba8unorm, write>.
((identifier) @constant.builtin
  (#match? @constant.builtin
    "^(r|rg|rgb|rgba|bgra)[0-9]+(unorm|snorm|uint|sint|float)$"))

; The built-in functions of WGSL.
(call
  name: (identifier) @function.builtin
  (#any-of? @function.builtin
    "abs" "acos" "acosh" "all" "any" "arrayLength" "asin" "asinh" "atan"
    "atan2" "atanh" "atomicAdd" "atomicAnd" "atomicCompareExchangeWeak"
    "atomicExchange" "atomicLoad" "atomicMax" "atomicMin" "atomicOr"
    "atomicStore" "atomicSub" "atomicXor" "bitcast" "ceil" "clamp" "cos"
    "cosh" "countLeadingZeros" "countOneBits" "countTrailingZeros" "cross"
    "degrees" "determinant" "distance" "dot" "dot4I8Packed" "dot4U8Packed"
    "dpdx" "dpdxCoarse" "dpdxFine" "dpdy" "dpdyCoarse" "dpdyFine" "exp"
    "exp2" "extractBits" "faceForward" "firstLeadingBit" "firstTrailingBit"
    "floor" "fma" "fract" "frexp" "fwidth" "fwidthCoarse" "fwidthFine"
    "insertBits" "inverseSqrt" "ldexp" "length" "log" "log2" "max" "min"
    "mix" "modf" "normalize" "pack2x16float" "pack2x16snorm"
    "pack2x16unorm" "pack4x8snorm" "pack4x8unorm" "pow" "quantizeToF16"
    "quadBroadcast" "radians" "reflect" "refract" "reverseBits" "round"
    "saturate" "select" "sign" "sin" "sinh" "smoothstep" "sqrt" "step"
    "storageBarrier" "subgroupAdd" "subgroupAll" "subgroupAny"
    "subgroupBallot" "subgroupBroadcast" "subgroupElect" "subgroupMax"
    "subgroupMin" "subgroupMul" "tan" "tanh" "textureBarrier"
    "textureDimensions" "textureGather" "textureGatherCompare"
    "textureLoad" "textureNumLayers" "textureNumLevels" "textureNumSamples"
    "textureSample" "textureSampleBaseClampToEdge" "textureSampleBias"
    "textureSampleCompare" "textureSampleCompareLevel" "textureSampleGrad"
    "textureSampleLevel" "textureStore" "transpose" "trunc"
    "unpack2x16float" "unpack2x16snorm" "unpack2x16unorm" "unpack4x8snorm"
    "unpack4x8unorm" "workgroupBarrier" "workgroupUniformLoad"))

; A constructor, as in vec4f(1.0) or Light(p, 1.0).
(call
  name: (identifier) @constructor
  (#match? @constructor
    "^(vec[234][iufh]?|mat[234]x[234][fh]?|array|bool|[iuf]32|f16|[A-Z][A-Za-z0-9_]*[a-z][A-Za-z0-9_]*)$"))

; The name of a function that a declaration makes.
((keyword
  "fn")
  .
  (call
    name: (identifier) @function))

; The name of a constant, as in const pi = 3.14 or override size = 64.
((keyword
  [
    "const"
    "override"
  ])
  .
  (identifier) @constant)
