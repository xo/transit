; The highlights of the small Puppet grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; manifest from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "class")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

[
  (string)
  (heredoc_body)
] @string

(regex) @string.regexp

(escape_sequence) @string.escape

(number) @number

(boolean) @boolean

(undef) @constant.builtin

(operator) @operator

[
  "=>"
  "+>"
] @operator

[
  ","
  ";"
  ":"
  "."
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
  "|"
] @punctuation.bracket

[
  "@("
  (heredoc_delimiter)
  (heredoc_end)
] @punctuation.delimiter

(heredoc_start
  [
    ":"
    ")"
  ] @punctuation.delimiter)

(heredoc_syntax) @label

(heredoc_escapes) @string.escape

(interpolation
  [
    "${"
    "}"
  ] @punctuation.special)

(variable) @variable

((variable) @variable.builtin
  (#any-of? @variable.builtin
    "$facts" "$trusted" "$server_facts" "$environment" "$title" "$name"
    "$module_name" "$caller_module_name"))

(type) @type

; The data types of the language.
((type) @type.builtin
  (#any-of? @type.builtin
    "Any" "Array" "Binary" "Boolean" "Callable" "CatalogEntry" "Class"
    "Collection" "Data" "Deferred" "Default" "Enum" "Error" "Float" "Hash"
    "Init" "Integer" "Iterable" "Iterator" "NotUndef" "Numeric" "Object"
    "Optional" "Pattern" "Regexp" "Resource" "RichData" "Runtime" "Scalar"
    "ScalarData" "SemVer" "SemVerRange" "Sensitive" "String" "Struct"
    "Timespan" "Timestamp" "Tuple" "Type" "TypeSet" "Undef" "Variant"))

(identifier) @variable

; A function that people call with no parentheses, as in include apache.
((identifier) @function.builtin
  (#any-of? @function.builtin
    "alert" "break" "contain" "crit" "debug" "emerg" "err" "fail" "include"
    "info" "next" "notice" "realize" "require" "return" "tag" "warning"))

; The name of a class after such a function. The pattern captures the function
; again, because it is the last pattern that finds it.
(element
  (identifier) @function.builtin
  .
  (identifier) @module
  (#any-of? @function.builtin "include" "contain" "require"))

(source_file
  (identifier) @function.builtin
  .
  (identifier) @module
  (#any-of? @function.builtin "include" "contain" "require"))

(keyword) @keyword

(keyword
  [
    "if"
    "elsif"
    "else"
    "unless"
    "case"
    "default"
  ]) @keyword.conditional

(keyword
  [
    "and"
    "or"
    "in"
  ]) @keyword.operator

(keyword
  [
    "define"
    "function"
    "plan"
  ]) @keyword.function

(keyword
  [
    "class"
    "node"
    "type"
  ]) @keyword.type

(keyword
  "import") @keyword.import

; The type of a resource, as in file { '/etc/motd': }.
((identifier) @type
  .
  (block))

; The first item of an interpolation is a variable with no $, as in
; ${name} or ${facts['os']}.
(interpolation
  (element
    .
    (identifier) @variable))

; An attribute of a resource or a key of a hash. A keyword can be the name
; of an attribute, as in unless => 'test -f x'.
([
  (identifier)
  (keyword)
] @property
  .
  [
    "=>"
    "+>"
  ])

; The calls, such as the calls after a dot.
(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "alert" "assert_type" "contain" "create_resources" "defined" "each"
    "empty" "epp" "fail" "file" "filter" "flatten" "generate" "hiera"
    "include" "inline_epp" "inline_template" "join" "keys" "length" "lookup"
    "map" "match" "merge" "new" "notice" "realize" "reduce" "regsubst"
    "require" "sha1" "split" "sprintf" "template" "type" "values"
    "versioncmp" "warning" "with"))

(member
  (identifier) @function.method.call)

(member
  (call
    name: (identifier) @function.method.call))

; The parameters of a lambda, as in |$key, $value| {.
("|"
  .
  (variable) @variable.parameter)

((variable) @variable.parameter
  .
  "|"
  .
  (block))

; The name that a declaration makes.
((keyword
  [
    "define"
    "function"
    "plan"
  ])
  .
  [
    (identifier) @function
    (call
      name: (identifier) @function)
  ])

((keyword
  [
    "class"
    "inherits"
  ])
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

; The name of a class that a manifest declares, as in class { 'apache': }.
((keyword
  [
    "class"
    "node"
  ])
  .
  (block
    .
    (element
      .
      (string) @type)))
