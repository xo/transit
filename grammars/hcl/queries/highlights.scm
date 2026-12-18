; The highlights of the small HCL grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt. When two patterns
; capture one node, the last one counts, so a pattern for a place comes
; after the pattern for the node.

(comment) @comment

[
  (string)
  (heredoc_body)
] @string

(escape_sequence) @string.escape

[
  (heredoc_start)
  (heredoc_end)
] @punctuation.delimiter

(number) @number

(boolean) @boolean

(null) @constant.builtin

(identifier) @variable

; The names that Terraform gives to the parts of a module, as in var.name.
((identifier) @variable.builtin
  (#any-of? @variable.builtin
    "count" "data" "each" "local" "module" "path" "self" "terraform" "var"))

(unary_operation
  operator: _ @operator)

(binary_operation
  operator: _ @operator)

[
  "="
  "=>"
  "?"
  ":"
] @operator

[
  "..."
  ".*"
  "[*]"
] @punctuation.special

[
  ","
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

(template_interpolation
  [
    "${"
    "}"
  ] @punctuation.special)

(template_directive
  [
    "%{"
    "}"
  ] @punctuation.special)

[
  "~"
] @punctuation.special

[
  "for"
  "in"
  "endfor"
] @keyword.repeat

[
  "if"
  "else"
  "endif"
] @keyword.conditional

(attribute_access
  name: (identifier) @variable.member)

(attribute
  name: (identifier) @variable.member)

(object_element
  key: (identifier) @variable.member)

(block
  type: (identifier) @type)

(block
  label: (identifier) @string)

(function_call
  name: (identifier) @function.call)

; The functions of HCL and of Terraform that people call most.
((function_call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "abs" "base64decode" "base64encode" "can" "ceil" "chomp" "coalesce"
    "compact" "concat" "contains" "distinct" "element" "file" "filebase64"
    "flatten" "floor" "format" "formatlist" "join" "jsondecode" "jsonencode"
    "keys" "length" "lookup" "lower" "max" "merge" "min" "range" "regex"
    "replace" "split" "substr" "templatefile" "tolist" "tomap" "tonumber"
    "toset" "tostring" "trimspace" "try" "upper" "values" "yamldecode"
    "yamlencode" "zipmap"))
