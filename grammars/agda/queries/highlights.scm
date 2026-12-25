; The highlights of the small Agda grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "data")
; finds one keyword. A node operator holds an anonymous node for each
; reserved operator, such as "→". When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.
;
; Agda has no rule for the case of a name. By custom, a type and a module
; start with a capital letter, so such a name is a type.

(comment) @comment

; A comment of the documentation, as in -- | or {-|.
((comment) @comment.documentation
  (#match? @comment.documentation "^(--+ *\\||\\{-\\|)"))

(pragma) @keyword.directive

[
  (pragma_start)
  (pragma_end)
  (backend)
] @keyword.directive

(string) @string

(escape_sequence) @string.escape

(char) @character

(number) @number

((number) @number.float
  (#match? @number.float "^-?[0-9][0-9_]*[.eE]"))

(operator) @punctuation.delimiter

(operator
  [
    "\\"
    "λ"
  ]) @keyword.function

(operator
  "∀") @keyword

[
  (operator
    "?")
  (hole)
] @character.special

";" @punctuation.delimiter

[
  "("
  ")"
  "{"
  "}"
  "⦃"
  "⦄"
] @punctuation.bracket

(identifier) @variable

((identifier) @type
  (#match? @type "^\\p{Lu}"))

((identifier) @type.builtin
  (#match? @type.builtin "^(Set|Prop|SSet)[0-9₀-₉ω]*$"))

; A name with no letter and no digit is an operator, as in + or ≡ or _∷_.
((identifier) @operator
  (#match? @operator "^[^\\p{L}\\p{N}]+$"))

((identifier) @character.special
  (#eq? @character.special "_"))

(qualified
  (module) @module)

(keyword) @keyword

(keyword
  [
    "hiding"
    "import"
    "module"
    "open"
    "public"
    "renaming"
    "using"
  ]) @keyword.import

(keyword
  [
    "data"
    "record"
  ]) @keyword.type

(keyword
  [
    "abstract"
    "instance"
    "macro"
    "opaque"
    "private"
  ]) @keyword.modifier

; The name of a module, as in module Main where or open import Data.Nat.
(source_file
  (keyword
    [
      "import"
      "module"
      "open"
    ])
  .
  [
    (identifier) @module
    (qualified
      (identifier) @module)
  ])

; The word as, as in import Data.Nat as N. It is not reserved.
(source_file
  [
    (identifier)
    (qualified)
  ]
  .
  (identifier) @keyword.import
  .
  (identifier) @module
  (#eq? @keyword.import "as"))

; The word to, as in renaming (x to y).
(source_file
  (keyword
    "renaming")
  .
  (list
    (identifier) @keyword.import)
  (#eq? @keyword.import "to"))

; The name in a type signature, as in _+_ : ℕ → ℕ → ℕ.
(source_file
  (identifier) @function
  .
  (operator
    ":"))

; The names of the arguments, as in (x y : A), {x : A} or ⦃ x : A ⦄.
(list
  (identifier)+ @variable.parameter
  .
  (operator
    ":"))

(object
  (identifier)+ @variable.parameter
  .
  (operator
    ":"))

(instance
  (identifier)+ @variable.parameter
  .
  (operator
    ":"))

; The name of a type, as in data List or record Pair.
(source_file
  (keyword
    [
      "data"
      "record"
    ])
  .
  (identifier) @type)

; The constructor of a record, as in constructor _,_.
(source_file
  (keyword
    "constructor")
  .
  (identifier) @constructor)

; A field of a record, as in record { fst = 1 ; snd = 2 }.
(object
  (identifier) @variable.member
  .
  (operator
    "="))
