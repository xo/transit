---- MODULE Clock ----
\* <- punctuation.special
\*   ^ keyword.import
\*          ^ module
EXTENDS Naturals, Sequences, TLC
\* <- keyword.import
\*      ^ module
\*              ^ punctuation.delimiter
\*                ^ module
\*                           ^ module
CONSTANT N (* text *)
\* <- keyword
\*       ^ variable
\*         ^ comment
Init == x \in {1, 1.5} /\ y = "a\n" /\ TRUE
\* <- function
\*   ^ punctuation.delimiter
\*        ^ keyword.operator
\*            ^ punctuation.bracket
\*             ^ number
\*                ^ number.float
\*                     ^ operator
\*                            ^ string
\*                              ^ string.escape
\*                                     ^ boolean
Max(a, b) == IF a > b THEN m.type ELSE UNCHANGED <<b>>
\* <- function
\* ^ punctuation.bracket
\*           ^ keyword.conditional
\*                ^ operator
\*                          ^ punctuation.delimiter
\*                           ^ variable.member
\*                                     ^ keyword.operator
\*                                               ^ punctuation.bracket
f[n \in Nat] == \A i \in Nat : [type |-> i]
\* <- function
\*      ^ type.builtin
\*              ^ keyword
\*                              ^ variable.member
\*                                   ^ punctuation.delimiter
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)
\* <- function
\*              ^ operator
\*                               ^ function.builtin
R == INSTANCE Other
\*   ^ keyword.import
\*            ^ module
THEOREM Safety == Spec => []Inv
\* <- keyword
\*      ^ function
<1>1. QED
\* <- label
\*    ^ keyword
(* --algorithm Swap {
\* <- keyword.directive
\*             ^ function
  macro inc(v) { Loop: while (x < 3) { if (a) { goto Loop; } } }
\*^ keyword
  \*    ^ function
  \*             ^ label
  \*                   ^ keyword.repeat
  \*                                   ^ keyword.conditional
  \*                                            ^ keyword
  \*                                                 ^ label
  process Foo begin A: return; define Inv == 1 } *)
\*^ keyword
  \*      ^ function
  \*          ^ keyword
  \*                                             ^ keyword.directive
====
