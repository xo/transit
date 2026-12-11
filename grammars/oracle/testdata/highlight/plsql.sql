DECLARE v emp.sal%TYPE := 0; c CONSTANT NUMBER := 1;
-- <- keyword
--      ^ variable
--        ^ variable
--            ^ variable.member
--               ^ operator
--                ^ attribute.builtin
--                     ^ operator
--                             ^ keyword
--                                      ^ type.builtin
BEGIN <<main_loop>> FOR r IN (SELECT * FROM t) LOOP v := v + r.x; END LOOP;
-- <- keyword
--    ^ punctuation.special
--      ^ label
--                  ^ keyword.repeat
--                      ^ variable
--                        ^ keyword.operator
--                            ^ keyword.statement
--                                             ^ keyword.repeat
  IF v > 1 THEN RAISE no_data_found; ELSIF v = 0 THEN NULL; END IF;
--^ keyword.conditional
--         ^ keyword.conditional
--              ^ keyword.exception
--                                   ^ keyword.conditional
--                                                    ^ constant.builtin
  execute immediate 'select 1 from dual';
--^ keyword
--        ^ keyword
--                   ^ keyword.statement
--                          ^ number
--                            ^ keyword
  dbms_output.put_line(SQL%ROWCOUNT);
--^ variable
--            ^ function.call
--                     ^ variable
--                         ^ attribute.builtin
EXCEPTION WHEN OTHERS THEN RETURN; END;
-- <- keyword.exception
--        ^ keyword.conditional
--             ^ keyword
--                         ^ keyword.return
--                                 ^ keyword
CREATE OR REPLACE PROCEDURE p (a IN NUMBER, b OUT VARCHAR2) AUTHID DEFINER IS
--                ^ keyword.function
--                          ^ function
--                             ^ variable.member
--                               ^ keyword.operator
--                                          ^ variable.member
--                                            ^ keyword
--                                                          ^ keyword
$IF $$debug $THEN NULL; $END
-- <- keyword.directive
--  ^ keyword.directive
