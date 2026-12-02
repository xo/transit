COPY lineitem TO 'lineitem.csv' (FORMAT csv, HEADER);
-- <- keyword.statement
--   ^ type
--            ^ keyword
--               ^ string
--                               ^ variable.parameter
--                                           ^ variable.parameter
ATTACH 'file.db' AS file_db (READ_ONLY); USE file_db; DETACH file_db;
-- <- keyword
--     ^ string
--                  ^ module
--                           ^ variable.parameter
--                                       ^ keyword
--                                           ^ module
--                                                    ^ keyword
--                                                           ^ module
SET GLOBAL threads = 4; RESET threads; PRAGMA explain_output = PHYSICAL_ONLY;
-- <- keyword.statement
--  ^ keyword
--         ^ variable.builtin
--                   ^ number
--                      ^ keyword.statement
--                            ^ variable.builtin
--                                     ^ keyword
--                                            ^ function.builtin
--                                                             ^ constant
INSTALL h3 FROM community; LOAD h3; EXPLAIN ANALYZE SELECT 1;
-- <- keyword
--      ^ module
--              ^ module
--                         ^ keyword.statement
--                              ^ module
--                                  ^ keyword.statement
--                                          ^ keyword.statement
PREPARE q AS SELECT $1; EXECUTE q(42); BEGIN TRANSACTION; COMMIT;
-- <- keyword.statement
--      ^ function
--                  ^ variable.parameter
--                      ^ keyword.statement
--                              ^ function.call
--                                     ^ keyword
--                                           ^ keyword.statement
--                                                        ^ keyword.statement
COMMENT ON TABLE t IS 'nice'; SHOW TABLES; DESCRIBE t; SUMMARIZE t;
-- <- keyword.statement
--               ^ type
--                 ^ keyword
--                            ^ keyword.statement
--                                 ^ keyword
--                                         ^ keyword
--                                                     ^ keyword
