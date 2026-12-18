-- The body of a DO block or of a function in single quotes, in which each
-- quote is doubled. The replacer of the package makes the quotes single.
DO 'BEGIN RAISE NOTICE ''hi %'', 1; END';
--  ^ keyword
--        ^ keyword
--                       ^ string
--                               ^ number
--                                  ^ keyword
CREATE FUNCTION f() RETURNS text AS 'BEGIN RETURN ''it''''s''; END' LANGUAGE plpgsql;
--                                   ^ keyword
--                                         ^ keyword
--                                                  ^ string
--                                                        ^ string
--                                                             ^ keyword
CREATE FUNCTION g() RETURNS text LANGUAGE sql AS 'SELECT ''it''''s''';
--                                                ^ keyword.statement
--                                                         ^ string
--                                                               ^ string
