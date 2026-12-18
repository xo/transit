; The highlights of the small F# grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "let") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node. A pattern that tests a node captures it with its own capture
; name, because the highlighter colors each capture.

(comment) @comment

((comment) @comment.documentation
  (#match? @comment.documentation "^///"))

[
  (string)
  (verbatim_string)
  (triple_quoted_string)
  (interpolated_string)
] @string

(escape_sequence) @string.escape

(character) @character

(number) @number

(unit_of_measure
  (measure) @type)

(type_variable) @type.parameter

(operator) @operator

(directive) @keyword.directive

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
  "[|"
  "|]"
  "[<"
  ">]"
  "{"
  "}"
  "{|"
  "|}"
] @punctuation.bracket

(interpolation
  [
    "{"
    "}"
  ] @punctuation.special)

(identifier) @variable

((identifier) @constructor
  (#any-of? @constructor "Some" "None" "Ok" "Error" "ValueSome" "ValueNone"))

((identifier) @function.builtin
  (#any-of? @function.builtin
    "printf" "printfn" "sprintf" "eprintf" "eprintfn" "failwith"
    "failwithf" "invalidArg" "invalidOp" "raise" "reraise" "ignore" "fst"
    "snd" "id" "box" "unbox" "ref" "typeof" "nameof" "async" "task" "seq"
    "query"))

(keyword) @keyword

(keyword
  [
    "fun"
    "function"
  ]) @keyword.function

(keyword
  [
    "if"
    "then"
    "else"
    "elif"
    "match"
    "with"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "for"
    "while"
    "do"
    "done"
    "in"
    "to"
    "downto"
  ]) @keyword.repeat

(keyword
  [
    "return"
    "yield"
    "return!"
    "yield!"
  ]) @keyword.return

(keyword
  [
    "let!"
    "use!"
    "do!"
    "match!"
    "and!"
  ]) @keyword.coroutine

(keyword
  "open") @keyword.import

(keyword
  [
    "module"
    "namespace"
  ]) @keyword.module

(keyword
  [
    "type"
    "class"
    "struct"
    "interface"
    "exception"
    "delegate"
    "of"
  ]) @keyword.type

(keyword
  [
    "try"
    "finally"
  ]) @keyword.exception

(keyword
  [
    "abstract"
    "default"
    "extern"
    "inline"
    "internal"
    "mutable"
    "override"
    "private"
    "public"
    "static"
  ]) @keyword.modifier

(keyword
  [
    "not"
    "or"
  ]) @keyword.operator

(keyword
  [
    "true"
    "false"
  ]) @boolean

(keyword
  "null") @constant.builtin

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "printf" "printfn" "sprintf" "eprintf" "eprintfn" "failwith"
    "failwithf" "invalidArg" "invalidOp" "raise" "reraise" "ignore" "fst"
    "snd" "id" "box" "unbox" "ref" "typeof" "nameof"))

(selector
  (identifier) @variable.member)

(selector
  (call
    name: (identifier) @function.method.call))

; A case of a union or of a pattern, as in | Circle of float or
; | Some x ->.
((operator) @operator
  .
  (identifier) @constructor
  (#eq? @operator "|")
  (#match? @constructor "^[A-Z]"))

; The name of a module, as in open System.IO or module Demo.
((keyword
  [
    "open"
    "module"
    "namespace"
  ])
  .
  (identifier) @module)

((keyword
  [
    "open"
    "module"
    "namespace"
  ])
  .
  (identifier)
  .
  (selector
    (identifier) @module))

; The name of a type, as in type Shape<'T> =.
((keyword
  "type")
  .
  (identifier) @type)

; A type after :, as in (x: int) or let f () : string.
(element
  ":"
  .
  (identifier) @type)

(source_file
  ":"
  .
  (identifier) @type)

; A field of a record, as in { X: float; Y: float }.
(block
  (element
    .
    (identifier) @variable.member
    .
    ":"))

(block
  (element
    ";"
    .
    (identifier) @variable.member
    .
    ":"))

; The name of a value or a function, as in let x = 1 or let f x = x.
((keyword
  [
    "let"
    "let!"
    "use"
    "use!"
    "val"
    "mutable"
  ])
  .
  (identifier) @variable)

((keyword
  [
    "let"
    "rec"
    "inline"
  ])
  .
  (identifier) @function
  .
  [
    (identifier)
    (list)
    (type_variable)
  ])

((keyword
  [
    "let"
    "rec"
    "inline"
  ])
  .
  (call
    name: (identifier) @function))

; The parameter of a lambda, as in fun x -> x.
((keyword
  "fun")
  .
  (identifier) @variable.parameter)

; A method or a property, as in member this.Area = ... .
((keyword
  [
    "member"
    "override"
    "abstract"
    "default"
  ])
  .
  (identifier)
  .
  (selector
    [
      (identifier) @function.method
      (call
        name: (identifier) @function.method)
    ]))

; The name of an attribute, as in [<EntryPoint>] or [<Obsolete("x")>].
(array
  "[<"
  .
  (element
    .
    [
      (identifier) @attribute
      (call
        name: (identifier) @attribute)
    ]))

; The types of F#, also after :.
((identifier) @type.builtin
  (#any-of? @type.builtin
    "bool" "byte" "sbyte" "char" "decimal" "double" "float" "float32"
    "int" "int8" "int16" "int32" "int64" "uint8" "uint16" "uint32" "uint64"
    "nativeint" "unativeint" "obj" "single" "string" "unit" "bigint" "exn"
    "list" "option" "voption" "array" "Result" "Async" "Task"))
