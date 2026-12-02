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
--                     ^ variable.member
--                              ^ variable.member
--                                       ^ keyword
--                                            ^ type
select * from "_tbl" where TRUE      and _id = 1;
--     ^ punctuation.special
--            ^ type
--                         ^ variable.member
--                                   ^ keyword
--                                       ^ variable.member
--                                             ^ number
