; The highlights of the small Rust grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt, and where it can, the
; capture names of the fixture grammar rust, so that the colors stay the
; same.
;
; The grammar reads a list of items, so the patterns find the parts of an
; item from the order of the items. A node keyword holds an anonymous node
; with the name of the keyword, so a pattern such as (keyword "fn") finds
; one keyword. When two patterns capture one node, the last one counts, so
; a pattern for a place comes after the pattern for the node.

[
  (line_comment)
  (block_comment)
] @comment

; A doc comment: ///, //!, /** or /*!, but not //// or /**/.
((line_comment) @comment.documentation
  (#match? @comment.documentation "^//(/[^/]|/$|!)"))

((block_comment) @comment.documentation
  (#match? @comment.documentation "^/[*]([*][^*/]|!)"))

[
  (string)
  (raw_string)
  (char_literal)
] @string

(escape_sequence) @escape

[
  (number)
  (true)
  (false)
] @constant.builtin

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

(keyword) @keyword

((self) @variable.builtin
  (#eq? @variable.builtin "self"))

((self) @type
  (#eq? @type "Self"))

(lifetime) @label

(attribute) @attribute

; A name that starts with a capital is a type or a variant of an enum. A
; name in capitals is a constant.
((identifier) @type
  (#match? @type "^[A-Z]"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

; The primitive types.
((identifier) @type.builtin
  (#any-of? @type.builtin
    "bool" "char" "str" "f32" "f64" "i8" "i16" "i32" "i64" "i128" "isize"
    "u8" "u16" "u32" "u64" "u128" "usize"))

(call
  name: (identifier) @function)

(macro
  name: (identifier) @function.macro)

(macro
  "!" @function.macro)

; The name of an attribute, as in #[test] or #[derive(Debug)].
(attribute
  (element
    .
    [
      (identifier) @attribute
      (call
        name: (identifier) @attribute)
    ]))

(field
  (identifier) @property)

(field
  (call
    name: (identifier) @function.method))

; The name of a function, as in fn f() or fn f<T>().
((keyword
  "fn")
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

; The parameters of a function: the first name of a part between two
; commas, before a :.
((keyword
  "fn")
  .
  (call
    (element
      .
      (identifier) @variable.parameter
      .
      ":")))

((keyword
  "fn")
  .
  (call
    (element
      .
      (keyword
        "mut")
      .
      (identifier) @variable.parameter
      .
      ":")))
