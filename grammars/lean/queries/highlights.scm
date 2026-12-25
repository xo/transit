; The highlights of the small Lean grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; definition from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "def")
; finds one keyword. A node operator holds an anonymous node for each
; reserved operator, such as ":=". When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

; A comment of the documentation, as in /-- text -/ or /-! text -/.
((comment) @comment.documentation
  (#match? @comment.documentation "^/-[-!]"))

[
  (string)
  (interpolated_string)
  (raw_string)
] @string

(escape_sequence) @string.escape

(interpolation
  [
    "{"
    "}"
  ] @punctuation.special)

(char) @character

(name_literal) @string.special.symbol

(quoted_token) @string.special

(number) @number

((number) @number.float
  (#match? @number.float "^[0-9][0-9_]*[.eE]"))

(boolean) @boolean

(operator) @operator

(operator
  [
    ":"
    ":="
    "|"
    "->"
    "→"
    "=>"
    "↦"
    ".."
    "."
  ]) @punctuation.delimiter

(operator
  [
    "∀"
    "∃"
    "∃!"
    "Σ"
    "Π"
  ]) @keyword

(operator
  "·") @punctuation.special

[
  ","
  ";"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "@["
  "⟨"
  "⟩"
] @punctuation.bracket

(object
  [
    "{"
    "}"
  ] @punctuation.bracket)

(identifier) @variable

((identifier) @character.special
  (#eq? @character.special "_"))

((identifier) @variable.builtin
  (#any-of? @variable.builtin "self" "this"))

(type_identifier) @type

((type_identifier) @type.builtin
  (#any-of? @type.builtin "Prop" "Sort" "Type"))

(accessor) @variable.member

(qualified
  (module) @module)

(command) @keyword.directive

(sorry) @keyword.exception

(keyword) @keyword

(keyword
  [
    "assume"
    "fun"
    "λ"
  ]) @keyword.function

(keyword
  [
    "else"
    "if"
    "match"
    "then"
    "unless"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "for"
    "repeat"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "export"
    "hiding"
    "import"
    "namespace"
    "open"
    "open_locale"
    "renaming"
  ]) @keyword.import

(keyword
  [
    "catch"
    "finally"
    "throw"
    "try"
  ]) @keyword.exception

(keyword
  "return") @keyword.return

(keyword
  [
    "class"
    "inductive"
    "structure"
  ]) @keyword.type

(keyword
  [
    "local"
    "meta"
    "mut"
    "noncomputable"
    "nonrec"
    "partial"
    "private"
    "protected"
    "public"
    "scoped"
    "unsafe"
  ]) @keyword.modifier

; A name that is always a tactic. Lean does not reserve these names.
((identifier) @function.builtin
  (#any-of? @function.builtin
    "aesop" "all_goals" "any_goals" "apply" "assumption" "by_cases"
    "by_contra" "cases" "congr" "conv" "conv_lhs" "conv_rhs" "convert"
    "dsimp" "exact" "exact_mod_cast" "exacts" "exfalso" "ext" "field_simp"
    "funext" "gcongr" "generalize" "grind" "induction" "intro" "intros"
    "linarith" "nlinarith" "norm_cast" "norm_num" "nth_rewrite" "obtain"
    "omega" "positivity" "push_cast" "push_neg" "rcases" "refine" "refine'"
    "rewrite" "rintro" "ring_nf" "rw" "rwa" "simp" "simp_all" "simp_arith"
    "simp_rw" "simpa" "specialize" "subst" "tauto" "unfold"))

; The first tactic of a proof, as in by ring, and the tactic after <;>.
(source_file
  [
    (keyword
      [
        "begin"
        "by"
      ])
    (operator
      [
        "<;>"
        "·"
      ])
  ]
  .
  (identifier) @function.builtin)

(element
  [
    (keyword
      "by")
    (operator
      "<;>")
  ]
  .
  (identifier) @function.builtin)

; The names of the attributes, as in @[simp, inline] or attribute [simp] f.
(attribute
  (element
    .
    (identifier) @attribute))

(source_file
  (keyword
    "attribute")
  .
  (array
    (element
      .
      (identifier) @attribute)))

; The names of the arguments, as in (x y : Nat) or {α : Type}.
(element
  (identifier)+ @variable.parameter
  .
  (operator
    ":"))

; A named argument, as in f (n := 1).
(list
  (element
    .
    (identifier) @variable.parameter
    .
    (operator
      ":=")))

; The parameter of a function, as in fun x => x.
(source_file
  (keyword
    [
      "assume"
      "fun"
      "λ"
    ])
  .
  (identifier) @variable.parameter)

(element
  (keyword
    [
      "assume"
      "fun"
      "λ"
    ])
  .
  (identifier) @variable.parameter)

; A field of a structure, as in { x := 1, y := 2 }.
(object
  (element
    .
    (identifier) @variable.member
    .
    (operator
      ":=")))

; The name of a definition, as in def f or theorem Nat.add_comm.
(source_file
  (keyword
    [
      "abbrev"
      "axiom"
      "constant"
      "def"
      "lemma"
      "opaque"
      "theorem"
    ])
  .
  [
    (identifier) @function
    (qualified
      (identifier) @function)
  ])

; The name of a definition of Lean 3, as in theorem nat.add_comm.
(source_file
  (keyword
    [
      "def"
      "lemma"
      "theorem"
    ])
  .
  (identifier)
  .
  (accessor) @function)

; The name of a type, as in structure Point or class has_add.
(source_file
  (keyword
    [
      "class"
      "inductive"
      "structure"
    ])
  .
  (identifier) @type)

; A constructor of a type, as in | nil : List α.
(source_file
  (operator
    "|")
  .
  (identifier) @constructor
  .
  (operator
    ":"))

; The name of a module or a namespace, as in import Mathlib.Data.Nat.Basic,
; open Nat or end Foo.
(source_file
  (keyword
    [
      "import"
      "namespace"
      "open"
      "open_locale"
      "section"
    ])
  .
  [
    (identifier) @module
    (type_identifier) @module
    (qualified
      (type_identifier) @module)
  ])

(source_file
  (keyword
    "end")
  .
  [
    (type_identifier) @module
    (qualified
      (type_identifier) @module)
  ])
