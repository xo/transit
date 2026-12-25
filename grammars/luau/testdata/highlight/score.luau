#!/usr/bin/env lune
--!strict
-- A comment.
export type Score = { name: string, read points: number, tag: Foo? }
-- <- keyword.import
--     ^ keyword.type
--          ^ type.definition
--                    ^ property
--                          ^ type.builtin
--                                  ^ keyword.modifier
--                                       ^ property
--                                               ^ type.builtin
--                                                            ^ type
type Op = "add" | nil
-- <- keyword.type
--   ^ type.definition
--        ^ string
--              ^ operator
--                ^ constant.builtin
type Fn = (number, x: Tag) -> string
--   ^ type.definition
--                 ^ variable.parameter
--                    ^ type
--                         ^ operator
--                            ^ type.builtin
local Players = game:GetService("Players")
-- <- keyword
--    ^ variable
--              ^ variable.builtin
--                  ^ punctuation.delimiter
--                   ^ function.method.call
--                             ^ punctuation.bracket
   @native
--  ^ attribute
local function award<T>(player: Player, n: number?, ...: T): Tag
--    ^ keyword.function
--             ^ function
--                      ^ variable.parameter
--                              ^ type
--                                      ^ variable.parameter
--                                         ^ type.builtin
--                                                  ^ punctuation.special
--                                                           ^ type
  local score = scores[MAX_ID] :: Score
--              ^ variable
--                     ^ constant
--                             ^ punctuation.delimiter
--                                ^ type
  score.points += 10
--      ^ variable.member
--             ^ operator
--                ^ number
  print(`{player.Name} \{ {#t} points`)
--^ function.builtin
--      ^ string
--       ^ punctuation.special
--        ^ variable
--               ^ variable.member
--                     ^ string.escape
--                             ^ string
  if not ok then continue end
--^ keyword.conditional
--   ^ keyword.operator
--          ^ keyword.conditional
--               ^ keyword.repeat
--                        ^ keyword
  return string.format("%d\n", true)
--^ keyword.return
--       ^ module.builtin
--              ^ function.method.call
--                        ^ string.escape
--                             ^ boolean
end
function M.f(a) end
--       ^ variable
--         ^ function
--           ^ variable.parameter
function M:g(self, b) end
--         ^ function.method
--           ^ variable.builtin
--                 ^ variable.parameter
function M.a.b() end
--       ^ variable
--           ^ function
local g = function(x, y) return y, "a" end
--                 ^ variable.parameter
--                    ^ variable.parameter
--                              ^ variable
local n: React.Node = f(require "x", part:Clone(), math.max(1))
--             ^ type
--                      ^ function.builtin
--                                        ^ function.method.call
--                                                 ^ module.builtin
local e: { Foo.Bar }, h: { a: React.Node, string }, b: buffer? = 1; k;
--                                  ^ type
--                                        ^ type.builtin
--                                                     ^ type.builtin
--                                                                  ^ variable
type function Keys(t) end
-- <- keyword.type
--            ^ function
export type function Vals(t) end
-- <- keyword.import
--     ^ keyword.type
--                   ^ function
    @[deprecated { use = "g" }]
--    ^ attribute
--                 ^ property
require "x"
-- <- function.builtin
f { key = 1 }
-- <- function.call
--  ^ property
--      ^ operator
