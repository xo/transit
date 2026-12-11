SELECT name, count() AS n FROM person WHERE age > $min AND tags CONTAINS 'a';
-- <- keyword.statement
--     ^ variable
--           ^ function.call
--                   ^ keyword
--                      ^ variable
--                        ^ keyword
--                             ^ type
--                                    ^ keyword
--                                          ^ variable
--                                              ^ operator
--                                                ^ variable.parameter
--                                                     ^ keyword.operator
--                                                              ^ keyword.operator
--                                                                       ^ string
CREATE person:tobie CONTENT { name: 'Tobie', born: d"1990-01-01", n: NONE };
-- <- keyword.statement
--     ^ constant
--                  ^ keyword
--                            ^ property
--                                  ^ string
--                                                 ^ string
--                                                                   ^ constant.builtin
DEFINE FIELD email ON TABLE user TYPE string ASSERT string::is::email($value);
-- <- keyword.statement
--     ^ keyword
--           ^ property
--                 ^ keyword
--                    ^ keyword
--                          ^ type
--                               ^ keyword
--                                    ^ type
--                                           ^ keyword
--                                                  ^ module
--                                                          ^ module
--                                                              ^ function.call
--                                                                    ^ variable.parameter
RETURN <int> "42", time::now(), 1h30m, true; -- a comment
-- <- keyword.return
--     ^ operator
--      ^ type
--           ^ string
--                 ^ module
--                       ^ function.call
--                              ^ number
--                                     ^ boolean
--                                           ^ comment
SELECT ->knows->person.name AS friends FROM ONLY user:1;
--     ^ operator
--       ^ variable
--                     ^ property
--                             ^ variable
--                                          ^ keyword
--                                               ^ constant
IF $x > 1 { RETURN 1; } ELSE { RETURN 2; };
-- <- keyword.conditional
-- ^ variable.parameter
--        ^ punctuation.bracket
--                  ^ punctuation.delimiter
--                      ^ keyword.conditional
