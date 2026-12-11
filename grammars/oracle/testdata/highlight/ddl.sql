CREATE TABLE hr.emp (id NUMBER(10) PRIMARY KEY, name VARCHAR2(100) NOT NULL, kind t_kind);
-- <- keyword.statement
--     ^ keyword
--           ^ module
--              ^ type
--                   ^ variable.member
--                      ^ type.builtin
--                             ^ number
--                                 ^ keyword
--                                         ^ keyword
--                                              ^ variable.member
--                                                   ^ type.builtin
--                                                                           ^ variable.member
--                                                                                ^ type
CREATE OR REPLACE TYPE point_t AS OBJECT (x NUMBER, y NUMBER);
-- <- keyword.statement
--     ^ keyword.operator
--        ^ keyword
--                ^ keyword
--                     ^ variable
--                                        ^ variable.member
--                                          ^ type.builtin
CREATE INDEX emp_ix ON emp (name) TABLESPACE users; -- a comment
--     ^ keyword
--           ^ type
--                  ^ keyword
--                                ^ variable
--                                                  ^ comment
DROP VIEW IF EXISTS v;
-- <- keyword.statement
--   ^ keyword
--        ^ keyword.conditional
--           ^ keyword.operator
--                  ^ type
