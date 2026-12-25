; The highlights of the small WebAssembly grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; The grammar reads lists of items, so the patterns find the parts of a field
; from the order of the items. A node keyword holds an anonymous node with
; the name of the word, so a pattern such as (keyword "func") finds one word.
; When two patterns capture one node, the last one counts, so a pattern for a
; place comes after the pattern for the node.

[
  (comment)
  (block_comment)
] @comment

(string) @string

(escape_sequence) @string.escape

(number) @number

[
  "("
  ")"
] @punctuation.bracket

"=" @operator

(identifier) @variable

(name) @variable

; An instruction, as in i32.add or local.get.
(instruction) @function.builtin

; The instructions with no dot in their name.
((identifier) @function.builtin
  (#any-of? @function.builtin "drop" "nop" "select" "unreachable"))

; The value types, the reference types, the heap types and the shapes of a
; vector.
((identifier) @type.builtin
  (#match? @type.builtin
    "^([if](8|16|32|64)|v128|[if](8|16|32|64)x[0-9]+|(any|eq|i31|struct|array|func|extern|exn|null|nullextern|nullfunc|nullexn|string)ref|anyfunc|any|eq|i31|struct|array|none|extern|noextern|nofunc|exn|noexn|null|u(8|16|32|64)|s(8|16|32|64)|f(32|64)|bool|char|string|record|variant|option|flags|enum|tuple|own|borrow|resource)$"))

; The words of the forms that few modules use.
((identifier) @keyword.modifier
  (#any-of? @keyword.modifier
    "binary" "definition" "either" "input" "output" "pagesize" "passive"
    "quote" "script" "shared" "unshared"))

(keyword) @keyword

(keyword
  "func") @keyword.function

(keyword
  "type") @keyword.type

(keyword
  [
    "alias"
    "component"
    "core"
    "export"
    "import"
    "instance"
    "module"
    "with"
  ]) @keyword.import

(keyword
  [
    "declare"
    "final"
    "mut"
  ]) @keyword.modifier

(keyword
  [
    "br_if"
    "br_on_cast"
    "br_on_cast_fail"
    "br_on_non_null"
    "br_on_null"
    "br_table"
    "else"
    "if"
    "then"
  ]) @keyword.conditional

(keyword
  [
    "br"
    "loop"
  ]) @keyword.repeat

(keyword
  [
    "return"
    "return_call"
    "return_call_indirect"
    "return_call_ref"
  ]) @keyword.return

(keyword
  [
    "catch"
    "catch_all"
    "catch_all_ref"
    "catch_ref"
    "delegate"
    "rethrow"
    "throw"
    "throw_ref"
    "try"
    "try_table"
  ]) @keyword.exception

; The commands of a script, as in (assert_return ...).
(keyword
  [
    "assert_exception"
    "assert_exhaustion"
    "assert_invalid"
    "assert_malformed"
    "assert_return"
    "assert_trap"
    "assert_unlinkable"
    "invoke"
    "register"
  ]) @keyword.debug

; An annotation, as in (@custom "name").
(annotation_name) @attribute

; A memory argument, as in offset=8.
(attribute
  name: (identifier) @attribute)

; The name of a function, as in (func $add ...).
((keyword
  [
    "func"
    "start"
  ])
  .
  (name) @function)

; The name of a function after a call, as in call $add or ref.func $add.
((keyword
  [
    "call"
    "return_call"
  ])
  .
  (name) @function.call)

((instruction) @function.builtin
  .
  (name) @function.call
  (#eq? @function.builtin "ref.func"))

; The name of a parameter, as in (param $x i32).
((keyword
  "param")
  .
  (name) @variable.parameter)

; The name of a type, as in (type $t ...) or (ref null $t).
((keyword
  [
    "call_ref"
    "ref"
    "return_call_ref"
    "sub"
    "type"
  ])
  .
  (name) @type)

((keyword
  "ref")
  .
  (identifier)
  .
  (name) @type)

; The name of a field of a structure, as in (field $x i32).
((keyword
  "field")
  .
  (name) @property)

; The name of a module.
((keyword
  [
    "component"
    "instance"
    "module"
  ])
  .
  (name) @module)

; A label, as in block $done, loop $top or br $top.
((keyword
  [
    "block"
    "br"
    "br_if"
    "br_on_cast"
    "br_on_cast_fail"
    "br_on_non_null"
    "br_on_null"
    "br_table"
    "delegate"
    "else"
    "end"
    "if"
    "loop"
    "rethrow"
    "try"
    "try_table"
  ])
  .
  (name) @label)
