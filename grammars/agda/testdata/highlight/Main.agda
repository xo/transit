{-# OPTIONS --safe #-}
-- <- keyword.directive
module Main {A : Set} where
-- <- keyword.import
--     ^ module
--           ^ variable.parameter
--             ^ punctuation.delimiter
--               ^ type.builtin
--                    ^ keyword
--          ^ punctuation.bracket
open import Data.Nat as N using (ℕ)
-- <- keyword.import
--          ^ module
--               ^ module
--                   ^ keyword.import
--                      ^ module
--                        ^ keyword.import
--                               ^ type
open import Function renaming (id to same)
--          ^ module
--                                ^ keyword.import
-- | A list.
-- <- comment.documentation
x = 1 -- a comment
--^ punctuation.delimiter
--  ^ number
--    ^ comment
private
-- <- keyword.modifier
data List (A B : Set₁) : Set where
-- <- keyword.type
--   ^ type
--         ^ variable.parameter
--           ^ variable.parameter
--               ^ type.builtin
  nil : List A
--^ function
  --    ^ type
  --         ^ type
  _∷_ : ∀ {x : A} → List A
--^ function
  --    ^ keyword
  --       ^ variable.parameter
  --              ^ punctuation.delimiter
record Pair : Set where
-- <- keyword.type
--     ^ type
  constructor _,_
--^ keyword
  --          ^ constructor
f : ⦃ eq : Eq A ⦄ → A
-- <- function
--  ^ punctuation.bracket
--    ^ variable.parameter
f _ = λ y → y + 1.5 ; {! y !}
--^ character.special
--    ^ keyword.function
--      ^ variable
--            ^ operator
--              ^ number.float
--                  ^ punctuation.delimiter
--                    ^ character.special
g = record { fst = "a\n" ; snd = 'c' } ?
--           ^ variable.member
--                 ^ string
--                   ^ string.escape
--                               ^ character
--                                     ^ character.special
{-# FOREIGN GHC import Data.Text #-}
-- <- keyword.directive
--          ^ keyword.directive
{-# FOREIGN JS const z = 1 #-}
--          ^ keyword.directive
