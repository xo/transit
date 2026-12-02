INSERT INTO hr.employees e (id, name) VALUES (1, DEFAULT) RETURNING id INTO :new_id;
-- <- keyword.statement
--     ^ keyword
--          ^ module
--             ^ type
--                       ^ variable
--                          ^ variable.member
--                                    ^ keyword.statement
--                                               ^ keyword
--                                                        ^ keyword
--                                                                          ^ variable.parameter
UPDATE employees e SET e.salary = 1 WHERE CURRENT OF emp_cur;
-- <- keyword.statement
--     ^ type
--               ^ variable
--                 ^ keyword.statement
--                       ^ variable.member
--                                        ^ keyword
--                                                   ^ variable
MERGE INTO t USING s ON (t.id = s.id) WHEN MATCHED THEN UPDATE SET t.a = s.a LOG ERRORS;
-- <- keyword
--         ^ type
--           ^ keyword
--                                         ^ keyword
--                                                                           ^ keyword
--                                                                               ^ keyword
COMMIT WORK; SAVEPOINT s1; ROLLBACK TO SAVEPOINT s1;
-- <- keyword.statement
--     ^ keyword.statement
--           ^ keyword.statement
--                     ^ label
--                         ^ keyword.statement
--                                               ^ label
ALTER SESSION SET nls_date_format = 'YYYY-MM-DD';
-- <- keyword.statement
--    ^ keyword
--                ^ variable.builtin
--                                  ^ string
ALTER SYSTEM KILL SESSION '13,8' IMMEDIATE;
--    ^ keyword
--           ^ keyword
--                        ^ string
--                               ^ keyword
GRANT CREATE SESSION, UNLIMITED TABLESPACE TO app WITH ADMIN OPTION;
-- <- keyword.statement
--    ^ keyword.statement
--                    ^ keyword
--                              ^ keyword
--                                            ^ variable
--                                                     ^ keyword
COMMENT ON TABLE hr.employees IS 'staff';
-- <- keyword.statement
--                  ^ type
--                            ^ keyword
--                               ^ string
