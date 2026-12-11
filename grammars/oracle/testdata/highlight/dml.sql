INSERT INTO emp (id, name) VALUES (1, 'Ann') RETURNING id INTO :new_id;
-- <- keyword.statement
--     ^ keyword
--          ^ type
--               ^ variable.member
--                   ^ variable.member
--                         ^ keyword
--                                    ^ string
--                                           ^ keyword.return
--                                                             ^ variable.parameter
UPDATE emp SET sal = sal * 1.1 WHERE id = 1;
-- <- keyword.statement
--     ^ type
--         ^ keyword
--             ^ variable
--                       ^ operator
--                         ^ number
MERGE INTO t USING s ON (t.id = s.id) WHEN MATCHED THEN UPDATE SET t.v = s.v;
-- <- keyword.statement
--    ^ keyword
--         ^ type
--           ^ keyword
--                                         ^ keyword
DELETE FROM emp WHERE id IN (SELECT id FROM old);
-- <- keyword.statement
--     ^ keyword
--          ^ type
--                       ^ keyword.operator
--                           ^ keyword.statement
--                                          ^ type
