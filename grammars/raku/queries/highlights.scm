; The highlights of the small Raku grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "sub")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

[
  (doc_comment)
  (pod)
] @comment.documentation

[
  (string)
  (quote)
  (words)
] @string

(escape_sequence) @string.escape

[
  (regex)
  (match)
  (substitution)
] @string.regexp

[
  (number)
  (version)
] @number

[
  (operator)
  "->"
] @operator

[
  ","
  ";"
  ":"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(variable) @variable

(interpolation) @variable

; An attribute of a class, as in $.x or $!x.
((variable) @variable.member
  (#match? @variable.member "^[$@%&][.!][A-Za-z_]"))

; The special variables of Raku, as in $_, $/, $0, @_, $*OUT or %*ENV.
((variable) @variable.builtin
  (#match? @variable.builtin "^([$@%][_/!]|\\$[0-9]+|[$@%&][*?^][A-Za-z_].*|\\$<.*)$"))

(colonpair) @string.special.symbol

(identifier) @variable

; A name in upper case first, such as Int or Foo::Bar, is a type.
((identifier) @type
  (#match? @type "^[A-Z]"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "True" "False" "Nil" "Inf" "NaN" "Empty"))

((identifier) @variable.builtin
  (#eq? @variable.builtin "self"))

; The routines of Raku, as in say, push or join.
((identifier) @function.builtin
  (#any-of? @function.builtin
    "abs" "chars" "chomp" "close" "defined" "die" "done-testing" "elems"
    "exit" "first" "flat" "get" "grep" "is-deeply" "join" "keys" "lc"
    "lines" "map" "max" "min" "nok" "note" "ok" "open" "pick" "plan" "pop"
    "print" "printf" "prompt" "push" "put" "rand" "reverse" "roll" "run"
    "say" "shift" "sleep" "slurp" "sort" "split" "sprintf" "spurt" "sqrt"
    "sum" "trim" "uc" "unique" "unshift" "values" "warn" "words"))

(keyword) @keyword

(keyword
  [
    "method"
    "multi"
    "only"
    "proto"
    "rule"
    "sub"
    "submethod"
    "token"
    "regex"
  ]) @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "default"
    "else"
    "elsif"
    "given"
    "if"
    "orwith"
    "unless"
    "when"
    "with"
    "without"
  ]) @keyword.conditional

(keyword
  [
    "for"
    "last"
    "loop"
    "next"
    "redo"
    "repeat"
    "until"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "CATCH"
    "CONTROL"
    "try"
  ]) @keyword.exception

(keyword
  [
    "import"
    "need"
    "require"
    "use"
  ]) @keyword.import

(keyword
  [
    "and"
    "andthen"
    "cmp"
    "div"
    "eq"
    "eqv"
    "gcd"
    "ge"
    "gt"
    "lcm"
    "le"
    "leg"
    "lt"
    "mod"
    "ne"
    "not"
    "or"
    "orelse"
    "so"
    "x"
    "xor"
    "xx"
  ]) @keyword.operator

(keyword
  [
    "constant"
    "has"
    "my"
    "our"
    "state"
  ]) @keyword.storage

(keyword
  [
    "class"
    "enum"
    "grammar"
    "role"
    "subset"
  ]) @keyword.type

(keyword
  [
    "module"
    "package"
    "unit"
  ]) @keyword.module

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "chars" "die" "elems" "grep" "join" "map" "note" "print" "printf"
    "push" "put" "say" "sort" "split" "sprintf" "sqrt" "warn"))

(method
  (identifier) @function.method.call)

(method
  (call
    name: (identifier) @function.method.call))

; The name of a routine, as in sub greet {, method area( or token TOP {.
((keyword
  [
    "method"
    "multi"
    "proto"
    "regex"
    "rule"
    "sub"
    "submethod"
    "token"
  ])
  .
  [
    (identifier) @function
    (call
      name: (identifier) @function)
  ])

; The name of a type, as in class Point or grammar G.
((keyword
  [
    "class"
    "enum"
    "grammar"
    "role"
    "subset"
  ])
  .
  (identifier) @type)

; The name of a module, as in use Test, need Foo or unit module Foo.
((keyword
  [
    "module"
    "need"
    "package"
    "require"
    "use"
  ])
  .
  (identifier) @module)

; The parameter of a pointy block, as in -> $x {. A pattern with no parent
; node takes seconds to compile, so each parent has a pattern. The inner _
; is an element. A pattern that names the element is slow to compile.
(source_file
  "->"
  .
  (variable) @variable.parameter)

(_
  (_
    "->"
    .
    (variable) @variable.parameter))

(ERROR
  (_
    "->"
    .
    (variable) @variable.parameter))

; A name before =>, as in (name => 1), is a key.
(_
  (_
    .
    [
      (identifier)
      (keyword)
    ] @string.special.key
    .
    (operator) @operator
    (#eq? @operator "=>")))

(ERROR
  (_
    .
    [
      (identifier)
      (keyword)
    ] @string.special.key
    .
    (operator) @operator
    (#eq? @operator "=>")))
