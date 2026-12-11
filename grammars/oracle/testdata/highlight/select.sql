SELECT DISTINCT e.ename, COUNT(*) AS n, NVL(e.comm, 0) FROM scott.emp e
-- <- keyword.statement
--     ^ keyword
--              ^ variable
--                ^ variable.member
--                       ^ function.builtin
--                             ^ operator
--                                ^ keyword
--                                   ^ variable
--                                      ^ function.builtin
--                                            ^ variable.member
--                                                  ^ number
--                                                     ^ keyword
--                                                          ^ module
--                                                                ^ type
  JOIN dept d ON d.deptno = e.deptno WHERE e.sal BETWEEN 1000 AND 2000
--^ keyword
--     ^ type
--            ^ keyword
--                 ^ variable.member
--                                               ^ keyword.operator
--                                                            ^ keyword.operator
  AND ROWNUM <= 10 AND e.hired > SYSDATE - 30 AND x IS NOT NULL;
--    ^ variable.builtin
--           ^ operator
--                               ^ variable.builtin
--                                                  ^ keyword.operator
--                                                     ^ keyword.operator
--                                                         ^ constant.builtin
SELECT q'[it's]', N'n', CAST(a AS NUMBER), t.a(+) FROM t@remote;
--     ^ string
--                ^ string
--                      ^ function.builtin
--                                ^ type.builtin
--                                             ^ operator
--                                                      ^ operator
--                                                       ^ module
SELECT CASE WHEN a > 1 THEN 'x' ELSE 'y' END FROM dual CONNECT BY PRIOR id = pid;
--     ^ keyword.conditional
--          ^ keyword.conditional
--                     ^ keyword.conditional
--                              ^ keyword.conditional
--                                       ^ keyword
--                                                ^ type
--                                                     ^ keyword
--                                                                ^ keyword.operator
