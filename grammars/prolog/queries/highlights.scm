; The highlights of the small Prolog grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; clause from the order of the items. The head of a clause is its first
; item. When two patterns capture one node, the last one counts, so a
; pattern for a place comes after the pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(number) @number

(variable) @variable

((variable) @variable.builtin
  (#eq? @variable.builtin "_"))

(atom) @string.special.symbol

(operator) @operator

((operator) @keyword
  (#eq? @keyword "!"))

((atom) @keyword.operator
  (#any-of? @keyword.operator "is" "mod" "rem" "xor" "div" "rdiv" "divmod"))

((atom) @constant.builtin
  (#any-of? @constant.builtin "true" "false" "fail" "halt" "nl"))

((atom) @keyword.directive
  (#any-of? @keyword.directive
    "discontiguous" "dynamic" "initialization" "meta_predicate" "multifile"
    "table"))

[
  ","
  "|"
  (end)
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(call
  name: (atom) @function.call)

((call
  name: (atom) @function.builtin)
  (#any-of? @function.builtin
    "append" "arg" "assert" "asserta" "assertz" "atom" "atom_codes"
    "atom_length" "atom_string" "atomic_list_concat" "between" "bagof"
    "call" "catch" "copy_term" "findall" "forall" "format" "functor"
    "is_list" "length" "msort" "member" "memberchk" "nb_getval" "nb_setval"
    "nonvar" "nth0" "nth1" "number" "number_codes" "once" "print" "read"
    "read_term" "retract" "reverse" "setof" "sort" "string_concat"
    "sub_atom" "succ" "sum_list" "throw" "var" "write" "writeln"
    "write_canonical"))

((call
  name: (atom) @keyword.import)
  (#any-of? @keyword.import "module" "use_module" "ensure_loaded" "include"))

; The head of a clause, as in foo(X) :- ... or foo.
(clause
  .
  [
    (atom) @function
    (call
      name: (atom) @function)
  ])
