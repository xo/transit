SELECT DISTINCT col1, count(*) AS n FROM ks.users WHERE id = ? AND age >= 18;
-- <- keyword.statement
--     ^ keyword
--              ^ variable
--                    ^ function.builtin
--                          ^ operator
--                             ^ keyword
--                                ^ variable
--                                  ^ keyword
--                                       ^ module
--                                          ^ type
--                                                         ^ operator
--                                                           ^ variable.parameter
--                                                             ^ keyword.operator
--                                                                        ^ number
CREATE TABLE IF NOT EXISTS t (id uuid PRIMARY KEY, name text, tags set<text>);
-- <- keyword.statement
--     ^ keyword
--                         ^ type
--                            ^ variable.member
--                               ^ type.builtin
--                                    ^ keyword
--                                                 ^ variable.member
--                                                      ^ type.builtin
--                                                                     ^ type.builtin
INSERT INTO t (a, b) VALUES ('x', {'k': true}) USING TTL 10;
-- <- keyword.statement
--          ^ type
--             ^ variable.member
--                ^ variable.member
--                           ^ string
--                                      ^ boolean
--                                                   ^ keyword
SELECT CAST(a AS text), toJson(b), myfunc(c) FROM t WHERE d = null;
--     ^ function.builtin
--               ^ type.builtin
--                      ^ function.builtin
--                                 ^ function.call
--                                                            ^ constant.builtin
LIST ROLES;
-- <- keyword.statement
--   ^ keyword
CREATE FUNCTION ks.f (a int) RETURNS int LANGUAGE java AS $$ return a; $$;
--              ^ module
--                 ^ function
--                      ^ type.builtin
--                                                        ^ string
UPDATE t SET m = {k: 1} WHERE c = 'x'; -- a comment
-- <- keyword.statement
--       ^ keyword
--                ^ property
--                                     ^ comment
CREATE TABLE t (a address, b frozen<address>) WITH x = 1;
--                ^ type
--                           ^ type.builtin
