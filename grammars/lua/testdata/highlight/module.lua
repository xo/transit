local json = require "json"
-- <- keyword
--    ^ variable
--           ^ function.builtin
--                   ^ string

local M = { NAME = "m", count = 0 }
--          ^ property
--                      ^ property
--                              ^ number

--[[ a long
comment ]] local MAX <const> = 10
--               ^ constant
--                   ^ attribute

function M.greet(name, ...)
-- <- keyword.function
--         ^ function
--               ^ variable.parameter
--                     ^ punctuation.special
  print("hi " .. name)
  -- <- function.builtin
  --          ^ operator
  return string.format("%s", [==[long ]] string]==])
  -- <- keyword.return
  --     ^ module.builtin
  --            ^ function.method.call
  --                         ^ string
end

function M:send(msg)
--         ^ function.method
--              ^ variable.parameter
  self.queue[#self.queue + 1] = msg
  -- <- variable.builtin
  --   ^ variable.member
  for i, v in ipairs(self.queue) do
  -- <- keyword.repeat
  --        ^ keyword
  --          ^ function.builtin
    if v == nil then goto continue end
    -- <- keyword.conditional
    --      ^ constant.builtin
    --                    ^ label
    widget:configure{ width = 10 }
    --     ^ function.method.call
    ::continue::
    -- <- label
  end
end

local ok = not true and false
--         ^ keyword.operator
--             ^ boolean
-- a comment
-- <- comment
