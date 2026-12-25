; The highlights of the Ninja grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt. When two patterns capture
; one node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

[
  "rule"
  "pool"
  "build"
  "default"
] @keyword

[
  "include"
  "subninja"
] @keyword.import

(rule
  name: (identifier) @function)

(pool
  name: (identifier) @type)

(build
  rule: (identifier) @function.call)

((build
  rule: (identifier) @function.builtin)
  (#eq? @function.builtin "phony"))

(path) @string.special.path

(variable
  name: (identifier) @variable)

; The variables that have a meaning in a rule, a build or a pool.
((variable
  name: (identifier) @property)
  (#any-of? @property
    "command" "depfile" "depth" "deps" "description" "dyndep" "generator"
    "msvc_deps_prefix" "pool" "restat" "rspfile" "rspfile_content"))

(value) @string

((value) @number
  (#match? @number "^[0-9]+(\\.[0-9]+)*$"))

(reference) @variable

((reference) @variable.builtin
  (#any-of? @variable.builtin
    "$in" "$out" "$in_newline" "${in}" "${out}" "${in_newline}"))

(escape_sequence) @string.escape

(line_continuation) @punctuation.special

[
  "="
  ":"
  "|"
  "||"
  "|@"
] @operator
