; The highlights of the small Clojure grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; A node special_form holds an anonymous node with the name of the form, so
; a pattern such as (special_form "defn") finds one form. The first symbol of
; a list is a function. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(regex) @string.regexp

(character) @character

(number) @number

(boolean) @boolean

(nil) @constant.builtin

(keyword) @string.special.symbol

(symbol) @variable

(tag) @attribute

[
  "'"
  "`"
  "~"
  "~@"
  "@"
  "#'"
  "^"
  "#^"
] @punctuation.special

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
  "#{"
  "#("
  "#?("
  "#?@("
  "#:{"
] @punctuation.bracket

; #_ and the form that it discards. The nodes in the form keep their colors.
(discard) @comment

(special_form) @keyword

(special_form
  [
    "def"
    "definterface"
    "defmacro"
    "defmethod"
    "defmulti"
    "defn"
    "defn-"
    "defonce"
    "defprotocol"
    "defrecord"
    "defstruct"
    "deftype"
    "fn"
    "fn*"
  ]) @keyword.function

(special_form
  [
    "case"
    "cond"
    "cond->"
    "cond->>"
    "condp"
    "if"
    "if-let"
    "if-not"
    "if-some"
    "when"
    "when-first"
    "when-let"
    "when-not"
    "when-some"
  ]) @keyword.conditional

(special_form
  [
    "doseq"
    "dotimes"
    "for"
    "loop"
    "recur"
    "while"
  ]) @keyword.repeat

(special_form
  [
    "catch"
    "finally"
    "throw"
    "try"
  ]) @keyword.exception

(special_form
  [
    "import"
    "in-ns"
    "ns"
    "refer"
    "require"
    "use"
  ]) @keyword.import

; The first symbol of a list is a function or a macro.
(list
  .
  (symbol) @function.call)

(list
  .
  (symbol) @function.builtin
  (#any-of? @function.builtin
    "apply" "assoc" "assoc-in" "atom" "comp" "concat" "conj" "cons" "count"
    "dec" "dissoc" "filter" "first" "get" "get-in" "identity" "inc" "into"
    "keys" "keyword" "last" "list" "map" "mapcat" "merge" "next" "nth"
    "partial" "println" "prn" "reduce" "remove" "rest" "reset!" "second"
    "seq" "str" "swap!" "symbol" "update" "update-in" "vals" "vec" "vector"))

; The name after a form that defines a function or a macro, as in (defn f [])
; or (defn ^:private f []).
(list
  .
  (special_form
    [
      "defmacro"
      "defmethod"
      "defmulti"
      "defn"
      "defn-"
    ])
  .
  (metadata)?
  .
  (symbol) @function)

; The name after def or defonce.
(list
  .
  (special_form
    [
      "def"
      "defonce"
    ])
  .
  (metadata)?
  .
  (symbol) @variable)

; The name of a type or a protocol.
(list
  .
  (special_form
    [
      "definterface"
      "defprotocol"
      "defrecord"
      "defstruct"
      "deftype"
    ])
  .
  (metadata)?
  .
  (symbol) @type)

; The name of a namespace, as in (ns my.app).
(list
  .
  (special_form
    "ns")
  .
  (metadata)?
  .
  (symbol) @module)

; The parameters of a function, as in (defn f [a b]), (defn f "doc" [a]) or
; (fn [x]). The vector of the parameters is the first vector of the form,
; after the name, the documentation and the metadata.
(list
  .
  (special_form
    [
      "defmacro"
      "defmethod"
      "defn"
      "defn-"
      "fn"
      "fn*"
    ])
  .
  [
    (symbol)
    (string)
    (map)
    (metadata)
  ]?
  .
  [
    (symbol)
    (string)
    (map)
    (metadata)
  ]?
  .
  [
    (symbol)
    (string)
    (map)
    (metadata)
  ]?
  .
  (vector
    (symbol) @variable.parameter))

; The parameters of each arity, as in (defn f ([a] a) ([a b] b)).
(list
  .
  (special_form
    [
      "defn"
      "defn-"
      "fn"
    ])
  (list
    .
    (vector
      (symbol) @variable.parameter)))

; The arguments of a function literal, as in #(+ % %2).
((symbol) @variable.builtin
  (#match? @variable.builtin "^%[0-9&]*$"))

; & before the rest of the parameters.
((symbol) @operator
  (#eq? @operator "&"))
