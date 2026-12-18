select 1 as n, 'two' as s from t where a = _v;
-- <- keyword.statement
--     ^ number
--       ^ keyword
--          ^ variable
--             ^ string
--                        ^ keyword
--                             ^ type
--                               ^ keyword
--                                     ^ variable.member
--                                       ^ operator
--                                         ^ variable.member
--                                           ^ punctuation.delimiter
select _name, '_name', "_name", TRUE     from _tbl;
-- <- keyword.statement
--     ^ variable.member
--            ^ string
--                     ^ string
--                              ^ boolean
--                                       ^ keyword
--                                            ^ type
select * from `_tbl` where TRUE      and _id = 1;
--     ^ punctuation.special
--            ^ type
--                         ^ boolean
--                                   ^ keyword.operator
--                                       ^ variable.member
select _utf8mb4 0x41, _binary'z' from t;
--     ^ type.builtin
--              ^ number
--                    ^ string
