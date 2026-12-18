; The injections of the TeX grammar. xo wrote this file (D145).
;
; The text of a minted environment goes to the language that the first
; argument of the environment names, as in \begin{minted}{python}.

(minted_environment
  (begin
    .
    (curly_group
      (text) @injection.language))
  (verbatim) @injection.content)
