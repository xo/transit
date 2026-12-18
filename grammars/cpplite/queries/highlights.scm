; The highlights of the small C++ grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt, and the names of the
; fixture grammars c and cpp where those grammars have one.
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
] @punctuation.special

(identifier) @variable

; A name in capitals is a constant or a macro, as in the fixture grammar c.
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
    name: (identifier) @function.special))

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

([
  (translation_unit
    (identifier)
    .
    (call
      name: (identifier) @function))
  (element
    (identifier)
    .
    (call
      name: (identifier) @function))
])

([
  (translation_unit
    (qualified_identifier)
    .
    (call
      name: (identifier) @function))
  (element
    (qualified_identifier)
    .
    (call
      name: (identifier) @function))
])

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
