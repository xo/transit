; The highlights of the small Smarty grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items in a tag, so the patterns find the parts
; of a tag from the order of the items. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

(block_tag) @keyword

(string) @string

(escape_sequence) @string.escape

(number) @number

[
  (operator)
  "="
] @operator

[
  ","
  ":"
  ";"
  "."
  "->"
  "?->"
  "::"
  "@"
  "|"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
] @punctuation.bracket

(tag
  [
    "{"
    "/"
    "}"
  ] @punctuation.special)

(variable) @variable

((variable) @variable.builtin
  (#any-of? @variable.builtin "$smarty" "$this"))

(config_variable) @constant

((identifier) @boolean
  (#any-of? @boolean "true" "false" "TRUE" "FALSE"))

((identifier) @constant.builtin
  (#any-of? @constant.builtin "null" "NULL"))

((identifier) @keyword.operator
  (#any-of? @keyword.operator
    "eq" "ne" "neq" "gt" "lt" "gte" "ge" "lte" "le" "and" "or" "xor" "not"
    "mod" "is" "div" "by" "even" "odd" "in" "matches" "instanceof"))

((identifier) @keyword
  (#any-of? @keyword "as" "to" "step"))

(call
  name: (identifier) @function.call)

(member
  (identifier) @variable.member)

(member
  (call
    name: (identifier) @function.method.call))

(modifier
  (identifier) @function)

(modifier
  (call
    name: (identifier) @function))

(attribute
  (identifier) @attribute)

; The name of a tag comes first. The name of a plugin or of a function of
; the template is a function.
(tag
  .
  (identifier) @function)

(tag
  .
  (identifier) @keyword
  (#any-of? @keyword
    "append" "assign" "block" "break" "capture" "config_load" "continue"
    "debug" "eval" "fetch" "function" "call" "insert" "ldelim" "nocache"
    "rdelim" "setfilter" "strip" "with"))

(tag
  .
  (identifier) @keyword.conditional
  (#any-of? @keyword.conditional "if" "elseif" "else"))

(tag
  .
  (identifier) @keyword.repeat
  (#any-of? @keyword.repeat
    "for" "forelse" "foreach" "foreachelse" "section" "sectionelse" "while"))

(tag
  .
  (identifier) @keyword.import
  (#any-of? @keyword.import "extends" "include" "include_php" "import"))
