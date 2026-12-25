-- | The main module.
-- <- comment.documentation
module Main (main) where
-- <- keyword.import
--     ^ module
--                 ^ keyword
import Prelude hiding (div)
--     ^ module
--             ^ keyword.import
import Data.Map as Map
--     ^ module
--          ^ module
--              ^ keyword.import
--                 ^ module
{- a block -}
-- <- comment
data Shape = Circle Number | Rect { width :: Number }
-- <- keyword.type
--   ^ type
--         ^ operator
--           ^ constructor
--                                  ^ variable.member
--                                           ^ type
type role Foo nominal
--   ^ keyword.type
--        ^ type
type Row r = ( x :: Int | r )
--   ^ type
--             ^ variable.member
--                  ^ type
instance Show Shape where
-- <- keyword
--       ^ type
area :: Shape -> Number
-- <- function
--   ^ operator
--      ^ type
name' ∷ ∀ a. Show a ⇒ a → String
-- <- function
--    ^ operator
--      ^ keyword
--         ^ punctuation.delimiter
--           ^ type
main = do
--     ^ keyword
  let user = { name: "Ann\n", age: 1_000, c: 'x', ok: true }
--    ^ variable
--           ^ punctuation.bracket
--             ^ variable.member
--                 ^ punctuation.delimiter
--                   ^ string
--                       ^ string.escape
--                          ^ punctuation.delimiter
--                                 ^ number
--                                           ^ character
--                                                    ^ boolean
  log $ user.name <> show (n `div` 1.5)
-- ^ variable
--    ^ operator
--           ^ variable.member
--                ^ operator
--                           ^ operator
--                                 ^ number.float
  case Map.lookup k m of _ -> pure """a"b"""
-- ^ keyword.conditional
--     ^ module
--         ^ function.call
--                       ^ character.special
--                         ^ operator
--                                 ^ string
  Ix.do foo
-- ^ module
--   ^ keyword
