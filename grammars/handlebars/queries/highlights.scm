; The highlights of the small Handlebars grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt. When two patterns
; capture one node, the last one counts, so a pattern for a place comes
; after the pattern for the node.

(comment) @comment

[
  "{{"
  "}}"
  "{{{"
  "}}}"
  "#"
  "^"
  "#>"
  "#*"
  "/"
  ">"
  "&"
] @punctuation.special

(string) @string

(number) @number

(keyword) @keyword

(identifier) @variable

(parent) @variable.builtin

; The tag {{.}} names the context.
(mustache
  (path) @variable.builtin
  (#eq? @variable.builtin "."))

((identifier) @variable.builtin
  (#eq? @variable.builtin "this"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "null" "undefined"))

(data) @variable.builtin

(data
  (identifier) @variable.member)

(path
  (identifier)
  (identifier) @variable.member)

(pair
  key: (key) @variable.parameter)

"=" @operator

[
  "|"
  "."
] @punctuation.delimiter

(path
  "/" @punctuation.delimiter)

[
  "("
  ")"
] @punctuation.bracket

; The helper of a tag, when it has arguments, as in {{link "home" url}}.
(mustache
  .
  (path
    (identifier) @function.call)
  .
  (_))

(subexpression
  .
  (path
    (identifier) @function.call))

; The helper or the section of a block, as in {{#list people}} or
; {{/list}}, and the name of a partial, as in {{> header}}.
(block_start
  .
  (path
    .
    (identifier) @function))

(block_end
  .
  (path
    .
    (identifier) @function))

(partial
  .
  (path
    .
    (identifier) @module))

; The helpers that Handlebars has.
(block_start
  .
  (path
    .
    (identifier) @keyword.conditional)
  (#any-of? @keyword.conditional "if" "unless"))

(block_end
  .
  (path
    .
    (identifier) @keyword.conditional)
  (#any-of? @keyword.conditional "if" "unless"))

(block_start
  .
  (path
    .
    (identifier) @keyword.repeat)
  (#eq? @keyword.repeat "each"))

(block_end
  .
  (path
    .
    (identifier) @keyword.repeat)
  (#eq? @keyword.repeat "each"))

(block_start
  .
  (path
    .
    (identifier) @keyword)
  (#any-of? @keyword "with" "let" "inline"))

(block_end
  .
  (path
    .
    (identifier) @keyword)
  (#any-of? @keyword "with" "let" "inline"))

(mustache
  (keyword)
  .
  (path
    .
    (identifier) @keyword.conditional)
  (#any-of? @keyword.conditional "if" "unless"))

(mustache
  .
  (path
    .
    (identifier) @function.builtin)
  .
  (_)
  (#any-of? @function.builtin "lookup" "log"))

(block_params
  (identifier) @variable.parameter)
