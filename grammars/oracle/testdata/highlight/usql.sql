select 1 as n, 'two' as s from t where a = _v;
-- <- keyword.statement
--     ^ number
--       ^ keyword
--          ^ variable
--             ^ string
--                        ^ keyword
--                             ^ type
--                               ^ keyword
--                                     ^ variable
--                                       ^ operator
--                                         ^ variable
--                                           ^ punctuation.delimiter
select _name, '_name', "_name", TRUE from _tbl where id = :id;
--     ^ variable
--            ^ string
--                     ^ variable
--                              ^ boolean
--                                        ^ type
--                                                        ^ variable.parameter
