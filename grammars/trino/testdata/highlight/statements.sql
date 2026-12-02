INSERT INTO lake.logs @ dev (msg) SELECT m FROM src;
-- <- keyword.statement
--     ^ keyword
--          ^ module
--               ^ type
--                    ^ punctuation.special
--                           ^ variable.member
--                                ^ keyword.statement
UPDATE stock SET qty = qty - 1 WHERE item = 'pen';
-- <- keyword.statement
--     ^ type
--           ^ keyword.statement
--               ^ variable.member
--                   ^ operator
--                                          ^ string
CREATE TABLE IF NOT EXISTS t (id bigint NOT NULL, ts timestamp(3) WITH (x = 1)) WITH (format = 'ORC');
-- <- keyword.statement
--     ^ keyword
--           ^ keyword
--                         ^ type
--                            ^ variable.member
--                               ^ type.builtin
--                                          ^ constant.builtin
--                                                   ^ type.builtin
--                                                                      ^ variable.parameter
--                                                                                    ^ variable.parameter
CREATE SCHEMA hive.web AUTHORIZATION ROLE admins;
--     ^ keyword
--            ^ module
--                 ^ module
--                     ^ keyword
--                                   ^ keyword
--                                        ^ variable
SET SESSION hive.codec = 'ZSTD';
-- <- keyword.statement
--  ^ keyword
--          ^ module
--               ^ variable.builtin
--                     ^ operator
CALL system.sync_partition_metadata('web', 'clicks', 'FULL');
-- <- keyword
--   ^ module
--          ^ function.call
--                                  ^ string
SHOW TABLES FROM hive.web LIKE 'c%';
-- <- keyword.statement
--   ^ keyword
--               ^ module
--                    ^ module
--                        ^ keyword
--                             ^ string
GRANT SELECT ON TABLE orders TO USER alice WITH GRANT OPTION;
-- <- keyword.statement
--    ^ keyword.statement
--                    ^ type
--                              ^ keyword
--                                   ^ variable
--                                                    ^ keyword
GRANT SELECT ON catalog_view sales.v TO ROLE readers;
-- <- keyword.statement
--              ^ keyword
--                           ^ module
--                                 ^ type
--                                   ^ keyword
--                                             ^ variable
ALTER catalog_view sales.v SET AUTHORIZATION owners;
-- <- keyword.statement
--    ^ keyword
--                       ^ type
--                         ^ keyword.statement
--                                           ^ variable
CREATE TABLE copy AS SELECT * FROM orders WITH NO DATA;
--                                        ^ keyword
--                                             ^ keyword
--                                                ^ keyword
