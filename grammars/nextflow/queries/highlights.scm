; The highlights of the small Nextflow grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "def")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(shebang) @comment

[
  (string)
  (gstring)
  (multiline_string)
  (assigned_string)
  (section_string)
  (dollar_slashy_string)
] @string

(slashy_string) @string.regexp

(escape_sequence) @string.escape

(number) @number

(boolean) @boolean

(null) @constant.builtin

[
  (operator)
  "->"
] @operator

(annotation) @attribute

[
  ","
  ";"
  ":"
  "."
  "?."
  "*."
  ".&"
  ".@"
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

(interpolation
  [
    "$"
    "${"
    "!{"
    "}"
  ] @punctuation.special)

(identifier) @variable

; A name that starts with a capital letter is a type, and a name in
; capitals with no lower case letter is a constant.
((identifier) @type
  (#match? @type "^[A-Z]"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

; The variables that Nextflow gives to a script.
((identifier) @variable.builtin
  (#any-of? @variable.builtin
    "it" "params" "task" "projectDir" "baseDir" "launchDir" "moduleDir"
    "workDir" "nextflow" "channel" "Channel"))

(primitive_type) @type.builtin

(keyword) @keyword

(keyword
  [
    "this"
    "super"
  ]) @variable.builtin

(keyword
  [
    "def"
    "process"
    "workflow"
  ]) @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "if"
    "else"
    "switch"
    "case"
    "default"
  ]) @keyword.conditional

(keyword
  [
    "for"
    "while"
    "do"
    "break"
    "continue"
  ]) @keyword.repeat

(keyword
  [
    "try"
    "catch"
    "finally"
    "throw"
    "throws"
  ]) @keyword.exception

(keyword
  [
    "from"
    "import"
    "include"
    "package"
  ]) @keyword.import

(keyword
  [
    "class"
    "enum"
    "interface"
    "trait"
  ]) @keyword.type

(keyword
  [
    "as"
    "in"
    "instanceof"
    "new"
  ]) @keyword.operator

(keyword
  [
    "abstract"
    "final"
    "private"
    "protected"
    "public"
    "static"
    "synchronized"
    "transient"
    "volatile"
  ]) @keyword.modifier

; The name of a section, such as input: or script:.
(section) @label

; A command call of a script, such as println "hi", cpus 4 or
; map { ... }: a name with an argument after it and no parentheses. A name in capitals is a type, as in
; implements Serializable {. This pattern and the next one have no parent
; node, because a parent node makes them slow to compile.
((identifier) @function.call
  .
  [
    (string)
    (gstring)
    (multiline_string)
    (number)
    (closure)
  ]
  (#not-match? @function.call "^[A-Z]"))

; A command call with a named argument, as in cache enabled: true.
; The second node is an identifier. A pattern that names it is slow to
; compile, so the predicates leave out the other nodes.
((identifier) @function.call
  .
  (_) @property
  .
  ":"
  (#not-match? @function.call "^[A-Z]")
  (#match? @property "^[\\p{L}_$][\\p{L}\\p{N}_$]*$")
  (#not-any-of? @property
    "abstract" "as" "assert" "break" "case" "catch" "class" "continue" "def"
    "default" "do" "else" "enum" "extends" "false" "final" "finally" "for"
    "from" "if" "implements" "import" "in" "include" "instanceof" "interface"
    "new" "null" "package" "private" "process" "protected" "public" "return"
    "static" "super" "switch" "synchronized" "this" "throw" "throws" "trait"
    "transient" "true" "try" "var" "volatile" "while" "workflow"))

; The calls, the methods and the properties.
(call
  name: (identifier) @function.call)

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.method.call))

; A method with a closure and no parentheses, as in ch.map { ... }.
((member
  (identifier) @function.method.call)
  .
  (closure))

; The key of a map or a named argument, as in [a: 1] or f(name: 'x').
(element
  key: (identifier) @property)

; The parameters of a closure, before ->, as in { k, v -> ... }.
(closure
  (_
    .
    (identifier) @variable.parameter
    .
    "->"))

(closure
  (_
    .
    (identifier) @variable.parameter .)
  (_
    .
    (identifier)
    .
    "->"))

; The key of a map that has the name of a section, as in [output: x].
(array
  (_
    .
    (section) @property))

(call
  (_
    .
    (section) @property))

; The directives of a process and the qualifiers of its inputs and outputs,
; as in cpus 4 and tuple val(id), path(reads).
(process_body
  (_
    (identifier) @function.builtin
    (#any-of? @function.builtin
      "accelerator" "afterScript" "arch" "array" "beforeScript" "cache"
      "clusterOptions" "conda" "container" "containerOptions" "cpus" "debug"
      "disk" "each" "env" "errorStrategy" "eval" "executor" "ext" "file"
      "label" "machineType" "maxErrors" "maxForks" "maxRetries" "memory"
      "module" "path" "penv" "publishDir" "queue" "resourceLabels" "scratch"
      "secret" "spack" "stageInMode" "stageOutMode" "stdin" "stdout"
      "storeDir" "tag" "time" "tuple" "val")))

(process_body
  (_
    (call
      name: (identifier) @function.builtin)
    (#any-of? @function.builtin
      "each" "env" "eval" "file" "path" "stdin" "stdout" "tuple" "val")))

; The name of a process, as in process ALIGN {.
(process
  name: (identifier) @function)

; The name of a workflow, as in workflow MAIN {.
((keyword
  [
    "class"
    "workflow"
  ])
  .
  (identifier) @function
  .
  (closure))

; The names that a script includes, as in include { ALIGN; SORT as S }.
((_
  [
    "import"
    "include"
  ])
  .
  (closure
    (_
      (identifier) @function)))

; A method that a class declares, as in void run() { or def run() {.
((call
  name: (identifier) @function.method)
  .
  (closure))

; The name of a type that a declaration makes, as in class Point.
((keyword
  [
    "class"
    "enum"
    "interface"
    "trait"
  ])
  .
  (identifier) @type)

; The name of a package, and the first name of an import. A pattern with
; one keyword is slow to compile here, so the pattern names two.
((keyword
  [
    "import"
    "package"
  ])
  .
  (identifier) @module)
