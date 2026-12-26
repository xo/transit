; The highlights of the small Ruby grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt, and the names of the
; fixture grammar ruby where that grammar has a name for the same thing.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "def")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

[
  (string)
  (subshell)
  (heredoc_start)
  (heredoc_body)
  (heredoc_end)
] @string

(escape_sequence) @escape

(interpolation) @embedded

(interpolation
  [
    "#{"
    "}"
  ] @punctuation.special)

[
  (symbol)
  (hash_key)
] @string.special.symbol

(regex) @string.special.regex

(number) @number

[
  (nil)
  (true)
  (false)
] @constant.builtin

[
  (self)
  (super)
] @variable.builtin

[
  (instance_variable)
  (class_variable)
] @property

(global_variable) @variable.global

(operator) @operator

[
  ","
  ";"
  ":"
  "."
  "&."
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

(block_parameters
  "|" @punctuation.bracket)

(identifier) @variable

(constant) @constructor

; A constant in capitals.
((constant) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

((identifier) @constant.builtin
  (#match? @constant.builtin "^__(FILE|LINE|ENCODING|method|dir)__$"))

(keyword) @keyword

(keyword
  "def") @keyword.function

(keyword
  [
    "return"
    "yield"
  ]) @keyword.return

(keyword
  [
    "case"
    "else"
    "elsif"
    "if"
    "then"
    "unless"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "for"
    "next"
    "redo"
    "retry"
    "until"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "begin"
    "ensure"
    "rescue"
  ]) @keyword.exception

(keyword
  [
    "and"
    "in"
    "not"
    "or"
  ]) @keyword.operator

(keyword
  "defined?") @function.method.builtin

; A method call with no parentheses, as in puts x or attr_reader :x. The
; inner _ is an element, or a heredoc. A pattern that names the element takes
; half a second to compile. The outer _ does not find ERROR.
(_
  (_
    (identifier) @function.method
    .
    [
      (identifier)
      (constant)
      (string)
      (symbol)
      (number)
      (hash_key)
      (instance_variable)
      (heredoc)
    ]))

(ERROR
  (_
    (identifier) @function.method
    .
    [
      (identifier)
      (constant)
      (string)
      (symbol)
      (number)
      (hash_key)
      (instance_variable)
      (heredoc)
    ]))

; A heredoc can hold the names that come after it on its first line. They are
; not method calls, so they get the colors of a name again.
(heredoc
  (identifier) @variable)

((heredoc
  (identifier) @constant.builtin)
  (#match? @constant.builtin "^__(FILE|LINE|ENCODING|method|dir)__$"))

(call
  name: [
    (identifier)
    (constant)
  ] @function.method)

(member
  (identifier) @function.method)

((identifier) @function.method.builtin
  (#any-of? @function.method.builtin
    "attr_accessor" "attr_reader" "attr_writer" "block_given?" "extend"
    "include" "lambda" "loop" "p" "prepend" "print" "proc" "puts" "raise"
    "require" "require_relative"))

((identifier) @keyword
  (#any-of? @keyword "private" "protected" "public" "module_function"))

; The name of a method, as in def name, def name(x) or def self.name.
((_
  "def")
  .
  [
    (identifier) @function.method
    (call
      name: (identifier) @function.method)
  ])

((_
  "def")
  .
  (self)
  .
  (member
    [
      (identifier) @function.method
      (call
        name: (identifier) @function.method)
    ]))

; The parameters of a method, as in def f(a, b = 1, *rest, key:, &blk).
((_
  "def")
  .
  (call
    (_
      .
      [
        (identifier) @variable.parameter
        (hash_key) @variable.parameter
      ])))

((_
  "def")
  .
  (call
    (_
      .
      (operator)
      .
      (identifier) @variable.parameter)))

((_
  "def")
  .
  (self)
  .
  (member
    (call
      (_
        .
        [
          (identifier) @variable.parameter
          (hash_key) @variable.parameter
        ]))))

; The parameters of a block, as in do |a, (b, c), key:|.
(block_parameters
  [
    (identifier) @variable.parameter
    (hash_key) @variable.parameter
  ])

(block_parameters
  (list
    (element
      (identifier) @variable.parameter)))

; The parameters of a lambda, as in ->(x) { x }.
((_) @_arrow
  .
  (list
    (_
      .
      (identifier) @variable.parameter))
  (#eq? @_arrow "->"))
