{-# LANGUAGE RecordWildCards #-}
-- <- keyword.directive
module Main (main) where
-- <- keyword.import
--     ^ module
--                 ^ keyword

import qualified Data.Map as M
--     ^ keyword.import
--               ^ module
--                    ^ module
--                        ^ keyword.import
--                           ^ module
import Data.List (foldl')
--          ^ module
--                ^ variable

{- a block {- nested -} comment -}
-- <- comment
data Shape = Circle Double | Rect { width :: Double }
-- <- keyword.type
--   ^ type
--         ^ operator
--           ^ constructor
--                                  ^ variable.member
--                                        ^ operator
--                                           ^ type
  deriving (Show, Eq)
--   ^ keyword
--          ^ constructor

area :: Shape -> Double
-- <- function
--   ^ operator
--      ^ type
area (Circle r) = pi * r ^ 2
--                         ^ number
area Rect{..} = width * 1.5e3
--                      ^ number.float

main :: IO ()
main = do
--     ^ keyword
  let x' = 'a' : "b\n -- text"
  --  ^ variable
  --       ^ character
  --             ^ string
  --               ^ string.escape
  --                  ^ string
      m = M.fromList [(1, True)]
      --  ^ module
      --    ^ variable
      --                  ^ boolean
  if x' `elem` "ab" then print m else pure ()
  -- <- keyword.conditional
  --    ^ operator
  --                ^ keyword.conditional
  --                             ^ keyword.conditional
  mapM_ print $ map (+ 1) [1 .. 10] >>= \_ -> []
  --          ^ operator
  --                         ^ operator
  --                                ^ operator
  --                                     ^ character.special
  where f = id . id -- a comment
  -- <- keyword
  --                ^ comment
