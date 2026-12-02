create or replace table t (id int not null, s string comment 'x') cluster by (id);
-- <- keyword.statement
--        ^ keyword
--                      ^ type
--                         ^ variable.member
--                            ^ type.builtin
--                                ^ keyword
--                                    ^ constant.builtin
--                                                   ^ keyword.statement
--                                                                ^ keyword
insert into t (a) values (1);
-- <- keyword.statement
--          ^ type
--             ^ variable.member
--                ^ keyword.statement
merge into t using s on t.k = s.k when matched then update set a = s.a;
-- <- keyword
--                                     ^ keyword
--                                                  ^ keyword.statement
--                                                             ^ variable.member
create function f(x int) returns int language sql as 'x + 1';
--     ^ keyword
--              ^ function
--                ^ variable.parameter
--                       ^ keyword
--                                   ^ keyword
--                                                   ^ string
create stage st url = 's3://b/';
--     ^ keyword
--           ^ type
--              ^ keyword
show tables like 'a%';
-- <- keyword.statement
--   ^ keyword
--          ^ keyword
grant select on table t to role r;
-- <- keyword.statement
--    ^ keyword
--                      ^ keyword
use warehouse w;
-- <- keyword
--  ^ keyword
--            ^ type
