-- An SQL statement of a body goes to the grammar postgres. The body of a
-- function in single quotes in that statement goes to postgres again, and
-- the replacer of the package postgres makes its quotes single.
BEGIN
CREATE FUNCTION g() RETURNS text LANGUAGE sql AS 'SELECT ''it''''s''';
--                                                ^ keyword.statement
--                                                         ^ string
--                                                               ^ string
END;
