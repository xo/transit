; The highlights of the small HLSL grammar. xo wrote this file (D145). It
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

; A name in the style of a type is a type, as in Light, and a name in
; capitals is a constant or a macro.
((identifier) @type
  (#match? @type "^[A-Z][A-Z0-9_]*[a-z][A-Za-z0-9_]*$"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

; The names of the basic types: the scalars, the vectors, such as float3, and
; the matrices, such as float4x4.
((identifier) @type.builtin
  (#match? @type.builtin
    "^((bool|int|uint|dword|half|float|double|min16float|min10float|min16int|min12int|min16uint|u?int(16|32|64)_t|float(16|32|64)_t|fixed|real)([1-4](x[1-4])?)?|void|string|vector|matrix|auto)$"))

((identifier) @constant.builtin
  (#eq? @constant.builtin "NULL"))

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
  "discard") @keyword.exception

(keyword
  [
    "cbuffer"
    "class"
    "enum"
    "interface"
    "namespace"
    "struct"
    "tbuffer"
    "typedef"
    "typename"
    "using"
  ]) @keyword.type

(keyword
  [
    "centroid"
    "column_major"
    "const"
    "export"
    "globallycoherent"
    "inline"
    "linear"
    "nointerpolation"
    "noperspective"
    "precise"
    "private"
    "protected"
    "public"
    "row_major"
    "sample"
    "snorm"
    "static"
    "unorm"
    "unsigned"
    "volatile"
  ]) @keyword.modifier

(keyword
  [
    "extern"
    "groupshared"
    "in"
    "inout"
    "out"
    "shared"
    "uniform"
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

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.method.call))

; The scope of a qualified name, as in Light::Sun.
(qualified_identifier
  scope: (namespace_identifier) @module)

; The built-in functions of HLSL.
(call
  name: (identifier) @function.builtin
  (#any-of? @function.builtin
    "abs" "acos" "all" "any" "asdouble" "asfloat" "asin" "asint" "asuint"
    "atan" "atan2" "ceil" "clamp" "clip" "cos" "cosh" "cross" "countbits"
    "AllMemoryBarrier" "AllMemoryBarrierWithGroupSync" "DeviceMemoryBarrier"
    "DeviceMemoryBarrierWithGroupSync" "GroupMemoryBarrier"
    "GroupMemoryBarrierWithGroupSync" "ddx" "ddx_coarse" "ddx_fine" "ddy"
    "ddy_coarse" "ddy_fine" "degrees" "determinant" "distance" "dot" "exp"
    "exp2" "f16tof32" "f32tof16" "faceforward" "firstbithigh" "firstbitlow"
    "floor" "fma" "fmod" "frac" "frexp" "fwidth" "InterlockedAdd"
    "InterlockedAnd" "InterlockedCompareExchange" "InterlockedCompareStore"
    "InterlockedExchange" "InterlockedMax" "InterlockedMin" "InterlockedOr"
    "InterlockedXor" "isfinite" "isinf" "isnan" "ldexp" "length" "lerp" "lit"
    "log" "log10" "log2" "mad" "max" "min" "modf" "mul" "normalize" "pow"
    "printf" "radians" "rcp" "reflect" "refract" "reversebits" "round"
    "rsqrt" "saturate" "sign" "sin" "sincos" "sinh" "smoothstep" "sqrt"
    "step" "tan" "tanh" "tex1D" "tex2D" "tex2Dbias" "tex2Dgrad" "tex2Dlod"
    "tex2Dproj" "tex3D" "tex3Dlod" "texCUBE" "texCUBElod" "transpose" "trunc"
    "TraceRay" "ReportHit" "CallShader" "IgnoreHit" "AcceptHitAndEndSearch"
    "DispatchMesh" "DispatchRaysIndex" "DispatchRaysDimensions"
    "WorldRayOrigin" "WorldRayDirection" "RayTCurrent" "RayTMin" "InstanceID"
    "InstanceIndex" "PrimitiveIndex" "HitKind" "SetMeshOutputCounts"
    "NonUniformResourceIndex" "WaveActiveAllTrue" "WaveActiveAnyTrue"
    "WaveActiveBallot" "WaveActiveMax" "WaveActiveMin" "WaveActiveSum"
    "WaveGetLaneCount" "WaveGetLaneIndex" "WaveIsFirstLane" "WavePrefixSum"
    "WaveReadLaneAt" "WaveReadLaneFirst"))

; The name of a function that a declaration or a definition makes, as in
; float4 main() or void f(int x). In a block, only a call with a block after it is a
; definition, because f(x); can be a statement.
(translation_unit
  (identifier)
  .
  (call
    name: (identifier) @function)
  (#not-any-of? @function "packoffset" "register"))

(element
  (identifier)
  .
  (call
    name: (identifier) @function)
  .
  (block))

; A definition whose type ends with an operator, as in Buffer<int> f() { }.
(translation_unit
  (operator)
  .
  (call
    name: (identifier) @function)
  .
  (block))

; The parameters of a function: the last name of a part between two commas,
; or the name before the colon of a semantic.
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
      ":")))

; The argument of a template in the parameters, as in
; OutputPatch<HSOut, 3> patch, is a type.
(translation_unit
  (identifier)
  .
  (call
    (element
      (operator
        "<")
      .
      (identifier) @type)))

; A constructor, as in float3(1, 0, 0). A cast is a group in parentheses.
(call
  name: (identifier) @constructor
  (#match? @constructor
    "^(bool|u?int|half|float|double|fixed|min16float)([1-4](x[1-4])?)?$"))

; The types of the resources and of the shader stages.
((identifier) @type.builtin
  (#match? @type.builtin
    "^((RW|RasterizerOrdered|FeedbackTexture)?(Texture(1D|2D|3D|Cube|2DMS)(Array)?|(Structured|ByteAddress)?Buffer)|FeedbackTexture2D(Array)?|(Append|Consume)StructuredBuffer|ConstantBuffer|TextureBuffer|RaytracingAccelerationStructure|RayDesc|RayQuery|BuiltInTriangleIntersectionAttributes|(In|Out)putPatch|(Point|Line|Triangle)Stream|Sampler(Comparison)?State|(Rasterizer|DepthStencil|Blend)State|sampler([123]D|CUBE)?|texture([123]D|CUBE)?)$"))

; The name of a type after struct, class, cbuffer and other keywords, and
; the name of a namespace.
((keyword
  [
    "cbuffer"
    "class"
    "enum"
    "interface"
    "struct"
    "tbuffer"
    "typename"
  ])
  .
  (identifier) @type)

((keyword
  "namespace")
  .
  (identifier) @module)

; The semantic of a member, a parameter or a function, as in : SV_Target or
; : TEXCOORD0. A name in capitals after a colon in a struct is a semantic
; too.
((identifier) @attribute
  (#match? @attribute
    "^([Ss][Vv]_[A-Za-z]+[0-9]*|(POSITIONT?|NORMAL|TANGENT|BINORMAL|BITANGENT|TEXCOORD|COLOR|PSIZE|BLENDINDICES|BLENDWEIGHTS?|VPOS|VFACE)[0-9]*)$"))

((keyword
  "struct")
  .
  (identifier)
  .
  (block
    (element
      ":"
      .
      (identifier) @attribute)))

; The place of a resource, as in : register(b0, space1).
(call
  name: (identifier) @attribute
  (#any-of? @attribute "packoffset" "register"))

(":"
  .
  (call
    (element
      .
      (identifier) @constant.builtin))
  (#match? @constant.builtin "^([bcstu]|space)[0-9]+$"))

; An attribute in single brackets, as in [numthreads(8, 8, 1)] or [unroll].
(array
  .
  (element
    .
    [
      (identifier) @attribute
      (call
        name: (identifier) @attribute)
    ]
    .)
  (#any-of? @attribute
    "allow_uav_condition" "branch" "call" "domain" "earlydepthstencil"
    "fastopt" "flatten" "forcecase" "instance" "loop" "maxtessfactor"
    "maxvertexcount" "numthreads" "outputcontrolpoints" "outputtopology"
    "partitioning" "patchconstantfunc" "raypayload" "RootSignature" "shader"
    "unroll" "WaveSize"))

; An attribute in double brackets, as in [[vk::binding(0)]].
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

; The primitive of a geometry shader, as in triangle VSOut input[3], and a
; pass of a technique.
(element
  .
  (identifier) @keyword.modifier
  .
  (identifier)
  (#any-of? @keyword.modifier
    "indices" "line" "lineadj" "payload" "point" "primitives" "triangle"
    "triangleadj" "vertices"))

(element
  (identifier) @keyword
  .
  (identifier)
  .
  (block)
  (#eq? @keyword "pass"))

; The name of a macro, as in #define PI 3.14 or #define SQ(x) x * x.
((preproc_define)
  .
  (identifier) @constant)

((preproc_define)
  .
  (call
    name: (identifier) @function.macro))
