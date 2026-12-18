; The highlights of the small Solidity grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "function") finds one keyword. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(doc_comment) @comment.documentation

[
  (string)
  (hex_string)
  (unicode_string)
] @string

(escape_sequence) @string.escape

(number) @number

(unit) @type.builtin

(operator) @operator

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
] @punctuation.bracket

(identifier) @variable

; The elementary types of Solidity, as in uint256, bytes32 and address.
((identifier) @type.builtin
  (#match? @type.builtin
    "^(u?int[0-9]*|bytes[0-9]*|u?fixed[0-9x]*|address|bool|string|byte)$"))

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @variable.builtin
  (#any-of? @variable.builtin "this" "super" "msg" "block" "tx" "abi"))

(keyword) @keyword

(pragma
  "pragma" @keyword.directive)

(pragma
  name: (identifier) @module)

(pragma
  value: (version) @string.special)

(keyword
  [
    "constructor"
    "fallback"
    "function"
    "modifier"
    "receive"
  ]) @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "case"
    "default"
    "else"
    "if"
    "switch"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "do"
    "for"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "catch"
    "try"
  ]) @keyword.exception

(keyword
  [
    "as"
    "from"
    "import"
    "using"
  ]) @keyword.import

(keyword
  [
    "contract"
    "enum"
    "error"
    "event"
    "interface"
    "library"
    "mapping"
    "struct"
    "type"
  ]) @keyword.type

(keyword
  [
    "abstract"
    "anonymous"
    "calldata"
    "constant"
    "external"
    "immutable"
    "indexed"
    "internal"
    "memory"
    "override"
    "payable"
    "private"
    "public"
    "pure"
    "storage"
    "transient"
    "view"
    "virtual"
  ]) @keyword.modifier

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "addmod" "assert" "blockhash" "ecrecover" "gasleft" "keccak256"
    "mulmod" "require" "revert" "ripemd160" "selfdestruct" "sha256"))

; A conversion to an elementary type, as in address(this).
((call
  name: (identifier) @type.builtin)
  (#match? @type.builtin
    "^(u?int[0-9]*|bytes[0-9]*|u?fixed[0-9x]*|address|bool|string|byte)$"))

(selector
  (identifier) @variable.member)

(selector
  (call
    name: (identifier) @function.method.call))

; The name of a function or of a modifier, as in function transfer(.
((keyword
  [
    "function"
    "modifier"
  ])
  .
  (call
    name: (identifier) @function))

; The parameters of a function, an event or an error: the last name of a
; part between two commas is a parameter when a type comes before it.
((keyword
  [
    "error"
    "event"
    "function"
    "modifier"
  ])
  .
  (call
    (element
      (_)
      .
      (identifier) @variable.parameter .)))

((keyword
  "returns")
  .
  (list
    (element
      (_)
      .
      (identifier) @variable.parameter .)))

; The name of a contract, an interface, a library, a struct or an enum, and
; the contracts after is.
((keyword
  [
    "contract"
    "enum"
    "interface"
    "is"
    "library"
    "struct"
  ])
  .
  (identifier) @type)

; The name of an event or an error, where it is declared, emitted or
; reverted.
((keyword
  [
    "emit"
    "error"
    "event"
  ])
  .
  (call
    name: (identifier) @type))

(element
  (identifier) @function.builtin
  .
  (call
    name: (identifier) @type)
  (#eq? @function.builtin "revert"))
