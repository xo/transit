; The injections of the small Agda grammar. xo wrote this file (D145).
;
; The pragma FOREIGN holds code of the language that its backend compiles to.

; {-# FOREIGN GHC import Data.Text #-}
((foreign
  backend: (backend) @_backend
  code: (code) @injection.content)
  (#match? @_backend "GHC")
  (#set! injection.language "haskell"))

; {-# FOREIGN JS const x = 1; #-}
((foreign
  backend: (backend) @_backend
  code: (code) @injection.content)
  (#match? @_backend "JS")
  (#set! injection.language "javascriptlite"))
