; The highlights of the small CUDA grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "class") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

[
  (string)
  (raw_string)
  (system_lib_string)
] @string

(literal_suffix) @string.special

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
  "<<<"
  ">>>"
] @punctuation.special

(identifier) @variable

; A name in capitals is a constant or a macro.
((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

; A name of a type of the standard library, such as size_t or FILE.
((identifier) @type
  (#match? @type "_t$"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "NULL" "nullptr"))

((identifier) @variable.builtin
  (#eq? @variable.builtin "this"))

; The vector types, as in float4, and the types of the CUDA runtime, as in
; cudaStream_t.
((identifier) @type.builtin
  (#match? @type.builtin
    "^(u?(char|short|int|long|longlong)[1-4]|(float|double|half)[1-4]|dim3|half|__half2?|cuda[A-Z][A-Za-z0-9]*_t|cuda(Error|Extent|PitchedPtr|Pos|ResourceDesc|TextureDesc|ChannelFormatDesc)|CU[a-z]+)$"))

; The built-in variables of a kernel.
((identifier) @variable.builtin
  (#any-of? @variable.builtin
    "blockDim" "blockIdx" "gridDim" "threadIdx" "warpSize"))

; The values of the CUDA runtime, as in cudaSuccess.
((identifier) @constant.builtin
  (#match? @constant.builtin
    "^cuda(Success|Memcpy[A-Z][A-Za-z]*|Error[A-Z][A-Za-z]*|HostAlloc[A-Z][A-Za-z]*|Event[A-Z][A-Za-z]*|InvalidDeviceId|MemAdvise[A-Z][A-Za-z]*)$"))

; The words that are keywords only in some places.
((identifier) @keyword.modifier
  (#any-of? @keyword.modifier "final" "override"))

((identifier) @keyword.import
  (#any-of? @keyword.import "import" "module"))

(primitive_type) @type.builtin

(keyword) @keyword

(keyword
  [
    "co_return"
    "return"
  ]) @keyword.return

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
    "catch"
    "throw"
    "try"
  ]) @keyword.exception

(keyword
  [
    "co_await"
    "co_yield"
  ]) @keyword.coroutine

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
    "alignas"
    "const"
    "consteval"
    "constexpr"
    "constinit"
    "explicit"
    "extern"
    "friend"
    "inline"
    "mutable"
    "noexcept"
    "private"
    "protected"
    "public"
    "register"
    "static"
    "thread_local"
    "virtual"
    "volatile"
  ]) @keyword.modifier

(keyword
  [
    "alignof"
    "and"
    "and_eq"
    "bitand"
    "bitor"
    "compl"
    "const_cast"
    "decltype"
    "delete"
    "dynamic_cast"
    "new"
    "not"
    "not_eq"
    "or"
    "or_eq"
    "reinterpret_cast"
    "sizeof"
    "static_cast"
    "typeid"
    "xor"
    "xor_eq"
  ]) @keyword.operator

; The memory spaces and the function qualifiers of CUDA.
(keyword
  [
    "__constant__"
    "__device__"
    "__global__"
    "__grid_constant__"
    "__host__"
    "__managed__"
    "__shared__"
  ]) @keyword.storage

(keyword
  [
    "__forceinline__"
    "__noinline__"
    "__nv_noinline__"
    "__restrict__"
  ]) @keyword.modifier

[
  (preproc_directive)
  (preproc_define)
] @keyword.directive

(preproc_include
  (preproc_directive) @keyword.import)

(message) @string

(call
  name: (identifier) @function.call)

; The functions of the CUDA runtime, the driver and a kernel.
(call
  name: (identifier) @function.builtin
  (#match? @function.builtin
    "^(cuda[A-Z][A-Za-z0-9_]*|cu[A-Z][A-Za-z0-9_]*|atomic(Add|Sub|Exch|Min|Max|Inc|Dec|CAS|And|Or|Xor)|__sync(threads|_synchronize|_warp|_block)[a-z_]*|__(clz|ffs|popc|brev|fma|sad|mul24|umul24|shfl|ballot|all|any)[a-z_]*|make_[a-z]+[1-4]|tex([123]D|Cubemap)[A-Za-z]*|surf[123]D[A-Za-z]*)$"))

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.method.call))

; The scope of a qualified name, as in std::string.
(qualified_identifier
  scope: (namespace_identifier) @module)

; A name with a scope in capitals is a type, as in Shape::Circle, and so
; are the common types of the standard library.
((qualified_identifier
  name: (identifier) @type)
  (#match? @type "^[A-Z]"))

((qualified_identifier
  name: (identifier) @type)
  (#any-of? @type
    "array" "deque" "function" "list" "map" "optional" "pair" "set"
    "shared_ptr" "span" "string" "string_view" "tuple" "unique_ptr"
    "unordered_map" "unordered_set" "variant" "vector" "weak_ptr"))

((qualified_identifier
  name: (identifier) @constant)
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

; The name of a macro, as in #define N 10 or #define F(x) x.
((preproc_define)
  .
  (identifier) @constant)

((preproc_define)
  .
  (call
    name: (identifier) @function.macro))

; The name of a function that a declaration or a definition makes, as in
; int f(), auto Widget::draw() or std::string name().
((primitive_type)
  .
  (call
    name: (identifier) @function))

((primitive_type)
  .
  (qualified_identifier
    name: (call
      name: (identifier) @function)))

; A type can also be a name, as in float4 f() or std::string f(). In a
; block, only a call with a block after it is a definition, because f(x); can
; be a statement.
(translation_unit
  (identifier)
  .
  (call
    name: (identifier) @function))

(translation_unit
  (qualified_identifier)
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

(element
  (qualified_identifier)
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

; The name of a kernel at its launch, as in f<<<grid, block>>>(x).
((identifier) @function.call
  .
  (launch))

; The name of a type after class, struct, union, enum, typename, concept
; or a base class, and the name of a namespace.
((keyword
  [
    "class"
    "concept"
    "enum"
    "private"
    "protected"
    "public"
    "struct"
    "typename"
    "union"
    "virtual"
  ])
  .
  (identifier) @type)

((keyword
  "namespace")
  .
  [
    (identifier) @module
    (qualified_identifier
      scope: (namespace_identifier)
      name: (identifier) @module)
  ])

; The name of an attribute, as in [[nodiscard]] or [[gnu::cold]].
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
