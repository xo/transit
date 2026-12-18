# D153. The SQL grammars inject embedded code

Status: Decided, amends D72, amended by D165.

A SQL grammar that xo writes holds code in another language, or SQL, in a
string: the body of a function in PL/Python or JavaScript, a body in single
quotes, and the dynamic SQL of `EXECUTE IMMEDIATE`. Before this decision,
only the grammar `postgres` injected a body, and only a body in dollar
quotes in PL/pgSQL or SQL. On 2026-12-05, the maintainer asked for the
others.

Each string of these grammars is one token, with its quotes, so a node for
the text between the quotes does not exist. The directive `#offset!` of
Neovim moves the range of a capture, and an injection query can trim the
quotes with it. The highlighter of upstream does not read it.

The maintainer decided on 2026-12-05:

1. The package `inject` has the option `WithOffset`. With it, `Layers` reads
   `#offset!` on the content capture of an injection pattern, with the four
   numbers of Neovim, and the layer parses the moved range. Without it,
   `Layers` does what the highlighter of upstream does, so the comparison
   with the Rust oracle does not change. The command `transit` and the
   highlight test of a grammar package use the option.
2. The injection queries of the SQL grammars that xo writes give this code to
   its grammar:
   - `postgres`: the body of a function or of `DO`, in dollar quotes or in
     single quotes, goes to `plpgsql` for PL/pgSQL, to `postgres` for SQL,
     to `python` for PL/Python (`plpython3u`, `plpythonu`), to `javascript`
     for PL/v8 and PL/JS, and to `bash` for PL/sh.
   - `sql`: the body of a function with `LANGUAGE PYTHON`, `JAVASCRIPT` or
     `JS`, `JAVA` or `SQL`, as Snowflake, BigQuery and Databricks write it,
     goes to that grammar, and the SQL of `EXECUTE IMMEDIATE` goes to `sql`.
     Each form of string, such as `$$`, `'''` and `r"""`, has a pattern of its
     own.
   - `trino`: the body of a function with `LANGUAGE PYTHON` goes to
     `python`.
   - `oracle`: the SQL of `EXECUTE IMMEDIATE`, also in a q-string, goes to
     `oracle`.
   - `sqlserver`: the SQL of `EXEC('...')` and of the first argument of
     `sp_executesql` goes to `sqlserver`, and the `@script` of
     `sp_execute_external_script` goes to `python` when its `@language` is
     `N'Python'`.
   - `mysql`: the SQL of `PREPARE ... FROM` goes to `mysql`.
3. Text in single quotes is injected too. A quote in it is doubled, such as
   `''U''`, so the injected grammar can read a string there in another way
   than the database does. The body in single quotes of a function of
   `postgres` was not injected before.
4. The command `transit` clears the colors of the layer around an injected
   layer inside its ranges before it paints the layer, so that the code of a
   body does not keep the color of the string. The quotes keep it.

These cannot be injected:

- A string of MySQL with a character set, such as `_utf8mb4'...'`, has a
  prefix of any length, which `#offset!` cannot trim.
- The strings of DuckDB and ClickHouse in dollar quotes name no language.
- The grammar of `cql`, which xo does not write, does not parse
  `LANGUAGE java AS ...`.
- `EXECUTE` of PL/pgSQL: the grammar `plpgsql` reads the whole command as
  one token, which goes to `postgres` as an expression, so the SQL in a
  string in it is a string of `postgres`.
- The language R of `sp_execute_external_script`, which has no grammar.
