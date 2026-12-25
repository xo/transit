; The highlights of the Typst grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; Code is a list of items, so the patterns find the parts of an expression
; from the order of the items. When two patterns capture one node, the last
; one counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

; Markup.
(heading
  (h1_marker)) @markup.heading.1

(heading
  (h2_marker)) @markup.heading.2

(heading
  (h3_marker)) @markup.heading.3

(heading
  (h4_marker)) @markup.heading.4

(heading
  (h5_marker)) @markup.heading.5

(heading
  (h6_marker)) @markup.heading.6

[
  (h1_marker)
  (h2_marker)
  (h3_marker)
  (h4_marker)
  (h5_marker)
  (h6_marker)
  (list_marker)
] @punctuation.special

(strong) @markup.strong

(emphasis) @markup.italic

(raw) @markup.raw

(raw_content) @markup.raw.block

(raw_delimiter) @punctuation.delimiter

(language) @label

(url) @markup.link.url

(label) @markup.link.label

(reference_name) @markup.link

(escape) @string.escape

(symbol) @character.special

; Code.
(identifier) @variable

(field) @property

(call
  name: [
    (identifier)
    (field)
  ] @function)

(keyword) @keyword

(constant) @constant.builtin

(string) @string

(number) @number

(operator) @operator

"#" @punctuation.special

[
  ","
  ":"
  ";"
] @punctuation.delimiter

[
  "("
  ")"
  "{"
  "}"
] @punctuation.bracket

(content
  [
    "["
    "]"
  ] @punctuation.bracket)

; The name of an argument, as in fill: red.
(arguments
  (identifier) @variable.parameter
  .
  ":")

; The parameters of a function that let defines.
(statement
  (keyword
    "let")
  .
  (call
    (arguments
      (identifier) @variable.parameter)))

(block
  (keyword
    "let")
  .
  (call
    (arguments
      (identifier) @variable.parameter)))

; The key of a dictionary.
(group
  (identifier) @property
  .
  ":")

; The function of a rule of set or show.
(statement
  (keyword
    [
      "set"
      "show"
    ])
  .
  (identifier) @function)

(block
  (keyword
    [
      "set"
      "show"
    ])
  .
  (identifier) @function)

; The parameter of a function with no name, as in it => it.body.
(statement
  (identifier) @variable.parameter
  .
  (operator
    "=>"))

(block
  (identifier) @variable.parameter
  .
  (operator
    "=>"))

(arguments
  (identifier) @variable.parameter
  .
  (operator
    "=>"))

; Math.
(math
  "$" @punctuation.special)

(math_symbol) @constant

(math_letter) @variable

(math_call
  name: (math_symbol) @function)

(math_bracket) @punctuation.bracket
