; The highlights of the small PHP grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt, and the names of the
; fixture grammar php where that grammar has a name for the same thing.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as
; (keyword "function") finds one keyword. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

[
  (php_tag)
  (php_end_tag)
] @tag

(comment) @comment

[
  (string)
  (heredoc_start)
  (heredoc_body)
  (heredoc_end)
] @string

(escape_sequence) @string.escape

(interpolation
  [
    "{$"
    "${"
    "}"
  ] @punctuation.special)

(number) @number

[
  (true)
  (false)
  (null)
] @constant.builtin

(cast) @type.builtin

(operator) @operator

[
  ","
  ";"
  ":"
  "\\"
  "->"
  "?->"
  "::"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(attribute
  [
    "#["
    "]"
  ] @punctuation.bracket)

(variable) @variable

((variable) @variable.builtin
  (#eq? @variable.builtin "$this"))

; A name that starts with a capital letter is most often a class.
((name) @type
  (#match? @type "^_?[A-Z]"))

; A name in capitals is a constant.
((name) @constant
  (#match? @constant "^_?[A-Z][A-Z0-9_]+$"))

((name) @constant.builtin
  (#match? @constant.builtin "^__[A-Z][A-Z0-9_]+__$"))

((name) @type.builtin
  (#any-of? @type.builtin
    "array" "bool" "callable" "float" "int" "iterable" "mixed" "never"
    "object" "parent" "self" "static" "string" "void"))

(keyword) @keyword

(keyword
  [
    "fn"
    "function"
  ]) @keyword.function

(keyword
  [
    "return"
    "yield"
  ]) @keyword.return

(keyword
  [
    "case"
    "default"
    "else"
    "elseif"
    "endif"
    "endswitch"
    "if"
    "match"
    "switch"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "do"
    "endfor"
    "endforeach"
    "endwhile"
    "for"
    "foreach"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "catch"
    "finally"
    "throw"
    "try"
  ]) @keyword.exception

(keyword
  [
    "include"
    "include_once"
    "namespace"
    "require"
    "require_once"
    "use"
  ]) @keyword.import

(keyword
  [
    "and"
    "instanceof"
    "or"
    "xor"
  ]) @keyword.operator

(keyword
  [
    "abstract"
    "const"
    "final"
    "private"
    "protected"
    "public"
    "readonly"
    "static"
    "var"
  ]) @keyword.modifier

(keyword
  [
    "die"
    "empty"
    "eval"
    "exit"
    "isset"
    "list"
    "unset"
  ]) @function.builtin

(call
  name: (name) @function)

(member
  [
    (name) @property
    (variable) @property
  ])

(member
  (call
    name: (name) @function.method))

(member
  "::"
  (name) @keyword
  (#eq? @keyword "class"))

; A variable in a string, and the name after {$ in a string.
(string
  (variable) @variable)

(interpolation
  .
  "{$"
  .
  (name) @variable)

((interpolation
  .
  "{$"
  .
  (name) @variable.builtin)
  (#eq? @variable.builtin "this"))

; The name of a namespace, as in namespace App\Models or use Foo\Bar.
((keyword
  [
    "namespace"
    "use"
  ])
  .
  (name) @module)

; The name of a class after new, extends, implements, instanceof, class,
; interface, trait and enum.
((keyword
  [
    "class"
    "enum"
    "extends"
    "implements"
    "instanceof"
    "interface"
    "new"
    "trait"
  ])
  .
  [
    (name) @type
    (call
      name: (name) @type)
  ])

((keyword
  "new")
  .
  [
    (name) @constructor
    (call
      name: (name) @constructor)
  ])

; The name of a function, as in function f().
((keyword
  "function")
  .
  (call
    name: (name) @function))

; The parameters of a function, as in function f(int $a, $b = 1) or
; fn($x) => $x.
((keyword
  "function")
  .
  (call
    (element
      (variable) @variable.parameter)))

((keyword
  [
    "fn"
    "function"
  ])
  .
  (list
    (element
      (variable) @variable.parameter)))

; The name of an attribute, as in #[Route("/")].
(attribute
  (element
    .
    [
      (name) @attribute
      (call
        name: (name) @attribute)
    ]))
