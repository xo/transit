use scripting additions
-- <- keyword.import
property total : 10
-- <- keyword.modifier
--       ^ property
--             ^ punctuation.delimiter
--               ^ number

on add(a, b) -- a comment
-- <- keyword.function
-- ^ function
--     ^ variable.parameter
--        ^ variable.parameter
--           ^ comment
  return a + b
  -- <- keyword.return
  --       ^ operator
end add
--  ^ function

on open theFiles
-- ^ function
--      ^ variable.parameter
end open

script Counter
-- <- keyword.type
--     ^ type
end script

tell application "Finder"
-- <- keyword
--   ^ type.builtin
--               ^ string
  activate
  -- <- function.builtin
  set x to {name:"a\n", size:my add(1, 2)}
  --  ^ variable
  --       ^ punctuation.bracket
  --        ^ property
  --               ^ string.escape
  --                         ^ variable.builtin
  --                            ^ function.call
  set y to x as text
  --         ^ keyword.operator
  --            ^ type.builtin
  set y to x as document
  --            ^ type
  set z to AppleScript's name & ¬
  --       ^ constant.builtin
  --                  ^ keyword.operator
  --                            ^ punctuation.special
    linefeed
end tell

if x is true then display dialog "Hi"
-- <- keyword.conditional
--   ^ keyword.operator
--      ^ boolean
--                ^ function.builtin
repeat 3 times
-- <- keyword.repeat
end repeat
try
-- <- keyword.exception
  set d to missing value
  --       ^ constant.builtin
  write d as «class utf8»
  --         ^ string.special
on error msg
-- <- keyword.exception
--       ^ variable.parameter
end try
