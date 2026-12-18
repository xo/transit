; The highlights of the small Elixir grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; definition from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "do")
; finds one keyword. The macros, such as def and if, are identifiers, so the
; patterns find them by their names. When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

[
  (string)
  (charlist)
] @string

(escape_sequence) @string.escape

(interpolation
  [
    "#{"
    "}"
  ] @punctuation.special)

(sigil) @string.special

((sigil) @string.regexp
  (#match? @string.regexp "^~[rR]"))

(char) @character

(number) @number

((number) @number.float
  (#match? @number.float "\\."))

(boolean) @boolean

(nil) @constant.builtin

[
  (atom)
  (key)
] @string.special.symbol

(attribute) @attribute

(operator) @operator

[
  ","
  ";"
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

; A name that starts with _ is not used.
((identifier) @comment.unused
  (#match? @comment.unused "^_"))

((identifier) @constant.builtin
  (#match? @constant.builtin "^__[A-Z]+__$"))

(module) @module

(call
  name: (identifier) @function.call)

(dot
  (identifier) @variable.member)

(dot
  (call
    name: (identifier) @function.call))

(keyword) @keyword

(keyword
  "fn") @keyword.function

(keyword
  [
    "after"
    "catch"
    "rescue"
  ]) @keyword.exception

(keyword
  [
    "and"
    "in"
    "not"
    "or"
    "when"
  ]) @keyword.operator

; The macros of the language. A pattern for a name also finds the name of
; a call.
((identifier) @keyword.function
  (#any-of? @keyword.function
    "def" "defp" "defmacro" "defmacrop" "defguard" "defguardp"
    "defdelegate" "defn" "defnp"))

((identifier) @keyword
  (#any-of? @keyword
    "defmodule" "defprotocol" "defimpl" "defstruct" "defexception"
    "defoverridable" "quote" "unquote" "unquote_splicing" "receive"
    "super"))

((identifier) @keyword.import
  (#any-of? @keyword.import "alias" "import" "require" "use"))

((identifier) @keyword.conditional
  (#any-of? @keyword.conditional "case" "cond" "if" "unless" "with"))

((identifier) @keyword.repeat
  (#eq? @keyword.repeat "for"))

((identifier) @keyword.exception
  (#any-of? @keyword.exception "raise" "reraise" "throw" "try"))

; The name of a function, as in def name(x) or defp name, do: 1.
(source_file
  (identifier) @keyword.function
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ]
  (#any-of? @keyword.function
    "def" "defp" "defmacro" "defmacrop" "defguard" "defguardp"
    "defdelegate" "defn" "defnp"))

; The documentation, as in @doc """text""".
(source_file
  (attribute) @attribute
  .
  [
    (string)
    (charlist)
    (sigil)
  ] @string.documentation
  (#any-of? @attribute "@doc" "@moduledoc" "@typedoc"))
