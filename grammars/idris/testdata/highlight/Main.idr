module Main
-- <- keyword.import
--     ^ module
import Data.Vect as V
-- <- keyword.import
--     ^ module
--          ^ module
--               ^ keyword.import
--                  ^ module
import public Data.List
--     ^ keyword.modifier
--            ^ module
--                 ^ module
%default total
-- <- keyword.directive
--       ^ keyword.modifier
||| A shape.
-- <- comment.documentation
data Shape : Nat -> Type where -- text
-- <- keyword.type
--   ^ type
--         ^ punctuation.delimiter
--           ^ type
--                  ^ type.builtin
--                       ^ keyword
--                             ^ comment
  Circle : (r, s : Double) -> (0 n m : Data.Nat) -> Shape
--^ constructor
  --        ^ variable
  --           ^ variable.parameter
  --               ^ type.builtin
  --                           ^ number
  --                             ^ variable.parameter
  --                               ^ variable.parameter
  --                                        ^ type
  --                                                ^ type
  --       ^ punctuation.bracket
  --         ^ punctuation.delimiter
record Point where
-- <- keyword.type
--     ^ type
  constructor MkPoint
--^ keyword
  --          ^ constructor
  (+++) : List a -> List a
 --^ function
  --      ^ type
area : Shape -> Double
-- <- function
--     ^ type
--              ^ type.builtin
area _ = p.width + ?rest `div` 0xFF
--   ^ character.special
--        ^ variable.member
--               ^ operator
--                 ^ character.special
--                       ^ operator
--                             ^ number
f x = if x == True then { a := 1.5 } p else 'c'
--    ^ keyword.conditional
--         ^ operator
--            ^ boolean
--                        ^ variable.member
--                             ^ number.float
--                                          ^ character
--                      ^ punctuation.bracket
g = "a\n \{show x} b" ++ #"raw\"#
--  ^ string
--    ^ string.escape
--       ^ punctuation.special
--         ^ variable
--               ^ punctuation.special
--                 ^ string
--                    ^ operator
--                       ^ string
