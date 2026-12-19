; The highlights of the small GLSL grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "struct") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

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

; A name in capitals is a constant or a macro, and a name in the style of a
; type is a struct or a block, as in Light.
((identifier) @type
  (#match? @type "^[A-Z][A-Z0-9_]*[a-z][A-Za-z0-9_]*$"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

; The built-in variables and constants, as in gl_Position.
((identifier) @variable.builtin
  (#match? @variable.builtin "^gl_"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

; The basic types, the vectors, the matrices, and the opaque types, such as
; sampler2D, image2D and texture2D.
((identifier) @type.builtin
  (#match? @type.builtin
    "^(void|bool|u?int|float|double|float16_t|u?int(8|16|32|64)_t|atomic_uint|accelerationStructureEXT|rayQueryEXT|[biudf]?vec[234]|(f16|i|u|i64|u64)?vec[234]|d?mat[234](x[234])?|f16mat[234](x[234])?|[iu]?(sampler|image|texture|subpassInput)[0-9A-Za-z]*|sampler|samplerShadow)$"))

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
    "struct"
    "subroutine"
  ]) @keyword.type

(keyword
  [
    "demote"
    "discard"
  ]) @keyword.exception

(keyword
  [
    "centroid"
    "coherent"
    "const"
    "flat"
    "highp"
    "invariant"
    "lowp"
    "mediump"
    "noperspective"
    "patch"
    "precise"
    "readonly"
    "restrict"
    "sample"
    "smooth"
    "volatile"
    "writeonly"
  ]) @keyword.modifier

(keyword
  [
    "attribute"
    "buffer"
    "callableDataEXT"
    "callableDataInEXT"
    "hitAttributeEXT"
    "in"
    "inout"
    "out"
    "perprimitiveEXT"
    "rayPayloadEXT"
    "rayPayloadInEXT"
    "shaderRecordEXT"
    "shared"
    "taskPayloadSharedEXT"
    "uniform"
    "varying"
  ]) @keyword.storage

[
  (preproc_directive)
  (preproc_define)
] @keyword.directive

(message) @string

(call
  name: (identifier) @function.call)

(member
  (identifier) @property)

; The built-in functions of GLSL.
(call
  name: (identifier) @function.builtin
  (#any-of? @function.builtin
    "abs" "acos" "acosh" "all" "any" "asin" "asinh" "atan" "atanh"
    "atomicAdd" "atomicAnd" "atomicCompSwap" "atomicExchange" "atomicMax"
    "atomicMin" "atomicOr" "atomicXor" "barrier" "bitCount"
    "bitfieldExtract" "bitfieldInsert" "bitfieldReverse" "ceil" "clamp" "cos"
    "cosh" "cross" "dFdx" "dFdy" "degrees" "determinant" "distance" "dot"
    "emitVertex" "EmitVertex" "EndPrimitive" "equal" "exp" "exp2"
    "faceforward" "findLSB" "findMSB" "floatBitsToInt" "floatBitsToUint"
    "floor" "fma" "fract" "fwidth" "greaterThan" "greaterThanEqual"
    "imageLoad" "imageSize" "imageStore" "intBitsToFloat" "inverse"
    "inversesqrt" "isinf" "isnan" "length" "lessThan" "lessThanEqual" "log"
    "log2" "matrixCompMult" "max" "memoryBarrier" "min" "mix" "mod" "modf"
    "normalize" "not" "notEqual" "outerProduct" "packHalf2x16"
    "packUnorm4x8" "pow" "radians" "reflect" "refract" "round" "sign" "sin"
    "sinh" "smoothstep" "sqrt" "step" "tan" "tanh" "texelFetch" "texture"
    "textureGrad" "textureLod" "textureOffset" "textureProj" "textureSize"
    "transpose" "trunc" "uintBitsToFloat" "unpackHalf2x16"
    "unpackUnorm4x8"))

; A constructor, as in vec3(1.0) or Light(p, 1.0).
(call
  name: (identifier) @constructor
  (#match? @constructor
    "^([biudf]?vec[234]|(f16|i64|u64)vec[234]|d?mat[234](x[234])?|[A-Z][A-Za-z0-9_]*[a-z][A-Za-z0-9_]*|bool|u?int|float|double)$"))

; A method, as in a.length().
(member
  (call
    name: (identifier) @function.method.call))

; The name of a function that a declaration or a definition makes, as in
; void main() or vec3 shade(vec3 n).
(translation_unit
  (identifier)
  .
  (call
    name: (identifier) @function))

; The parameters of a function: the last name of a part between two commas.
(translation_unit
  (identifier)
  .
  (call
    (element
      (identifier) @variable.parameter .)))

; The name of a struct, and the name of a block after uniform, buffer, in
; or out, as in uniform Matrices { ... }.
((keyword
  "struct")
  .
  (identifier) @type)

((keyword
  [
    "buffer"
    "in"
    "out"
    "uniform"
  ])
  .
  (identifier) @type
  .
  (block))

; The qualifiers in layout(...), as in layout(location = 0).
((keyword
  "layout")
  .
  (list
    (element
      .
      (identifier) @attribute)))

; The name of a macro, as in #define PI 3.14 or #define SQ(x) x * x.
((preproc_define)
  .
  (identifier) @constant)

((preproc_define)
  .
  (call
    name: (identifier) @function.macro))
