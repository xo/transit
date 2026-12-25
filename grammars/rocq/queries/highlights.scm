; The highlights of the small Rocq grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; The grammar reads a list of sentences, and each sentence is a list of
; items. So the patterns find the parts of a definition from the order of
; the items. A node command or keyword holds an anonymous node with its name,
; so a pattern such as (command "Lemma") finds one command. A node operator
; holds an anonymous node for each reserved operator, such as ":=". When two
; patterns capture one node, the last one counts, so a pattern for a place
; comes after the pattern for the node.

(comment) @comment

; A comment of the documentation, as in (** text *).
((comment) @comment.documentation
  (#match? @comment.documentation "^\\(\\*\\*[^*)]"))

(string) @string

(number) @number

((number) @number.float
  (#match? @number.float "^[0-9][0-9_]*[.eE]"))

(operator) @operator

(operator
  [
    ":"
    ":="
    "|"
    "->"
    "→"
    "=>"
    ".."
  ]) @punctuation.delimiter

(operator
  [
    "∀"
    "∃"
    "λ"
  ]) @keyword

[
  "."
  "..."
  ","
  ";"
] @punctuation.delimiter

[
  "("
  ")"
  ".("
  "["
  "]"
  "#["
] @punctuation.bracket

(object
  [
    "{"
    "}"
  ] @punctuation.bracket)

(bullet) @punctuation.special

(identifier) @variable

((identifier) @character.special
  (#eq? @character.special "_"))

((identifier) @type.builtin
  (#any-of? @type.builtin "Prop" "SProp" "Set" "Type"))

((identifier) @boolean
  (#any-of? @boolean "false" "true"))

(accessor) @variable.member

; The parts of a qualified name, as in Coq.Lists.List or Nat.add.
(qualified
  .
  (identifier) @module)

(qualified
  (accessor) @module
  (#match? @module "^\\.[A-Z]"))

(scope) @label

(attribute
  (identifier) @attribute)

(keyword) @keyword

(keyword
  "fun") @keyword.function

(keyword
  [
    "else"
    "if"
    "lazymatch"
    "match"
    "multimatch"
    "then"
  ]) @keyword.conditional

; A tactic at the start of a sentence, as in intros n, or after a semicolon.
(sentence
  .
  (identifier) @function.builtin)

(sentence
  ";"
  .
  (identifier) @function.builtin)

; The tactic after a tactic that takes one, as in now auto or try lia.
(sentence
  (identifier) @keyword
  .
  (identifier) @function.builtin
  (#any-of? @keyword "now" "once" "progress" "repeat" "try"))

; A command that the grammar does not know, as in Equations f.
(sentence
  .
  (identifier) @keyword
  (#match? @keyword "^[A-Z]"))

(command) @keyword

((command) @keyword.import
  (#any-of? @keyword.import
    "Export" "From" "Import" "Include" "Module" "Require"))

((command) @keyword.type
  (#any-of? @keyword.type
    "Class" "CoInductive" "Inductive" "Record" "Structure" "Variant"))

((command) @keyword.modifier
  (#any-of? @keyword.modifier
    "Global" "Local" "Monomorphic" "Polymorphic" "Program"))

((command) @keyword.exception
  (#any-of? @keyword.exception "Abort" "Admitted" "Fail"))

; The modules after Require, Import and Export, and the module after From.
(sentence
  (command
    [
      "Export"
      "Import"
      "Module"
      "Require"
    ])
  .
  (identifier)+ @module)

(sentence
  .
  (command) @keyword.import
  .
  (identifier) @module
  (#eq? @keyword.import "From"))

; The name of a definition or a statement, as in Lemma add_comm.
(sentence
  (command
    [
      "Axiom"
      "Canonical"
      "CoFixpoint"
      "Coercion"
      "Corollary"
      "Definition"
      "Example"
      "Fact"
      "Fixpoint"
      "Function"
      "Instance"
      "Lemma"
      "Let"
      "Ltac"
      "Ltac2"
      "Parameter"
      "Proposition"
      "Remark"
      "Theorem"
    ])
  .
  (identifier) @function)

; The name of a type, as in Inductive nat or Record point.
(sentence
  (command
    [
      "Class"
      "CoInductive"
      "Inductive"
      "Record"
      "Structure"
      "Variant"
    ])
  .
  (identifier) @type)

; A constructor in the definition of a type, as in | S : nat -> nat.
(sentence
  (operator
    "|")
  .
  (identifier) @constructor
  .
  (operator
    ":"))

; A constructor in a pattern, as in | S n => n.
(sentence
  (operator
    "|")
  .
  (identifier) @constructor
  (#match? @constructor "^[A-Z]"))

; The names of the arguments, as in (n m : nat) or {A : Type}.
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

; The parameter of a function, as in fun x => x.
(sentence
  (keyword
    "fun")
  .
  (identifier) @variable.parameter)

(list
  (keyword
    "fun")
  .
  (identifier) @variable.parameter)
