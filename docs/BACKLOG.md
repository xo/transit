# Backlog

This document lists work that is known and not done. Each item names the
decision or the question that found it.

A decision is not a backlog item. It goes in [`decisions/`](decisions/README.md).
A question for the maintainers goes at the end of [`PLAN.md`](PLAN.md), under
Open questions for the maintainers. When an item here is done, delete it, and
record in `decisions/` anything that was decided on the way (dbmeta D110).

## Units in progress

An agent claims a unit of port work here before it starts, with the unit, the
agent and the date, and deletes the claim when the maintainers commit the unit
(D50, D61).

| Unit | Agent | Date |
| --- | --- | --- |

## The generator

### Port the log of the generator

Upstream writes log lines with `debug!` and `info!` in `build_tables/`, and
`report_state_info` in `build_tables.rs` writes the parse states of one rule
for the option `--report-states-for-rule` of the tool. The generator has no
logger yet, so the port leaves them out. The generator logs with `log/slog`
(D67). Add the logger to the options, then port the lines,
`report_state_info` and `--report-states-for-rule`. Some functions of
`build_lex_table.go` then take the `StrPool` again, as upstream does.

Since 4c6466d7 of upstream, the checks of `minimize_parse_table.rs` return
an `Option<Conflict>`, and only `log_conflict` reads it. The Go checks
return a bool, because nothing reads the conflict yet. Port `Conflict` and
`log_conflict` with the logger. Since cb89ce9f of upstream, the merger of
states also has `log_token_conflict` and `TakeableTokens::conflict`, which
exist only for the log.

## The runtime

### Support the Neovim dialect when the tier 1 grammars need it

D69 defers `#lua-match?` of D55 and the rest of the Neovim dialect of
queries. When the work on the tier 1 grammars needs them, build the parts
that "What support would take" in [`NEOVIM.md`](NEOVIM.md) lists. The first
part is the port of the matcher of LuaJIT 2.1 from `src/lib_string.c`, for
`#lua-match?`.

## The grammars

### Finish the queries of the PostgreSQL grammar

The grammar `postgres` that xo writes (D122) leaves out these forms:

- `DEFAULT` and a value with no `ON EMPTY` or `ON ERROR` after it, in a
  column of `XMLTABLE`, as in `COLUMNS a int DEFAULT 0`. It cost 195 parse
  states and 35 large states.
- An expression other than a string as the `PATH` of a column of
  `XMLTABLE`. PostgreSQL takes an expression there. A primary
  expression there cost 196 parse states and 15 large states.
- A view or an index in `CREATE SCHEMA` with another statement after it,
  as in `CREATE SCHEMA s CREATE VIEW v AS SELECT 1 CREATE TABLE t (a int)`.
  The grammar takes a view or an index only as the last statement. A view
  or an index that another statement can follow cost 64 large states,
  because the states after its last expression are copied for `CREATE`
  and `GRANT`.

### Forms that the SQL Server grammar leaves out

The SQL Server grammar that xo writes (D124) reads each statement of the
Transact-SQL reference of SQL Server 2025. It leaves out these forms:

- `MATCH` and `SHORTEST_PATH` of the graph tables, as in
  `WHERE MATCH(p-(f)->q)`, and `WITHIN GROUP (GRAPH PATH)`.
- A statement that changes data with `OUTPUT` as a derived table, as in
  `SELECT * FROM (DELETE FROM t OUTPUT deleted.*) AS d`. It costs about 720
  parse states, because the parser needs the states of each such statement
  again with `)` after it.
- The number of a procedure in a group, as in `EXEC p;2` and `CREATE
  PROCEDURE p;2`, because the `;` ends the statement.
- The old form of `RAISERROR` with no parentheses, as in
  `RAISERROR 50001 'text'`, which SQL Server 2012 removed.
- `MOVE CONVERSATION` right after a statement with no semicolon. `MOVE` is
  not a word that starts a statement for the external scanner, because
  `MOVE` comes after a comma in the options of `RESTORE`, where the list of
  words can end.
- `ORDER` after the columns of a CLR table-valued function, as in `RETURNS
  TABLE (a int) ORDER (a) AS EXTERNAL NAME x.y.z`.
- A join on the right side of a join with no parentheses, as in `a JOIN b
  JOIN c ON c.x = b.x ON b.y = a.y`.
- A query in parentheses as a statement right after a statement with no
  semicolon, as in `SELECT 1 (SELECT 2)`. The external scanner gives the end
  of a statement only before a word, because `RETURN (SELECT ...)` returns
  the value of the query.
- `WITH XMLNAMESPACES` in `CREATE SELECTIVE XML INDEX`. The external scanner
  gives the end of a statement before `WITH XMLNAMESPACES`, because it
  starts a query.
- `ADD SIGNATURE` and `ADD SENSITIVITY CLASSIFICATION` right after a
  statement with no semicolon. `ADD` is not a word that starts a statement
  for the external scanner, because `ADD` comes in the options of a
  statement, as in `CREATE EVENT SESSION s ON SERVER ADD EVENT e`.
- The statements of Azure Synapse Analytics, Analytics Platform System and
  Microsoft Fabric that SQL Server does not have, such as `CREATE
  MATERIALIZED VIEW`, `CREATE REMOTE TABLE AS SELECT`, `RENAME OBJECT`,
  `COPY INTO` and `EXPLAIN`.

These faults remain:

- `THROW` is not reserved, but a word at the end of a statement that is
  `THROW` starts a statement, as in `SELECT * FROM t THROW 50000, 'x', 1`.
  The server reads such a `THROW` as the alias of the table.
- The grammar takes `GO` in a block, and the server does not.
- The grammar takes the clauses of `UPDATE`, `DELETE` and `MERGE` after
  their first part in any order, and more than once, as it takes the
  clauses of a query.
- The grammar takes the parts of a constraint and the properties of a
  column in any order, and `OR ALTER` after `CREATE` for each kind of
  object.
- The statements that define objects with no rule of their own, such as
  `CREATE LOGIN` and `ALTER DATABASE`, read their options as a list of
  words. The words in the tree are keywords, also where they name an
  object, as in `CREATE USER u FOR LOGIN l`.
- `FOREIGN` is not in the reserved set, so it can be a name where the
  server finds an error.

- The reserved words that name functions, such as `LEFT`, `COALESCE` and
  `CURRENT_USER`, are not in the reserved set, because each group of them
  is one token. So such a word can be an alias, as in `SELECT a left`,
  where the server finds an error.
- `PRECISION` is not in the reserved set, because scripts read the column
  `precision` of `sys.columns` with no brackets.
- `ENABLE` and `DISABLE` are one token, so a batch cannot start with the
  call of a procedure with the name `enable` or `disable` and no `EXECUTE`.
- The command of `DBCC` and the words of its options are keywords in the
  tree, as the options of the other statements that end in a list of words
  are.

### Forms that the SQLite grammar leaves out

The SQLite grammar that xo writes (D126) reads each statement of the SQL
reference of SQLite. It leaves out these forms:

- A block comment with no `*/`, which SQLite reads to the end of the input.
  A regular expression of tree-sitter cannot find the end of the input, so
  the grammar needs an external scanner for it.
- A name in single quotes where SQLite takes a name, as in
  `SELECT * FROM 'a'`. A string is a name only as an alias and as the
  schema of `ATTACH`.
- Two constraints of a table with no comma between them, as in
  `PRIMARY KEY (a) UNIQUE (b)`. SQLite takes them. After a column, the
  grammar cannot tell a constraint of the table from a constraint of the
  column with one token of lookahead.
- A semicolon in an argument of a module, as in
  `USING define((SELECT 1; SELECT 2))`. SQLite gives the text of the
  argument to the module.

### Forms that the DuckDB grammar leaves out

The DuckDB grammar that xo writes (D126) reads each statement of the SQL
documentation of DuckDB 2.0. It does not read the statements of the
community extension DuckPGQ, such as `CREATE PROPERTY GRAPH`, `DROP
PROPERTY GRAPH` and `GRAPH_TABLE` in `FROM`. A user turns on their syntax
with `SET active_grammar_extensions`, and they are not a part of the SQL of
DuckDB. The grammar leaves out these forms of a query:

- A name with more parts than four for a column, three for a table and
  three for a function or a type, as in `SELECT * FROM db.s1.s2.t`. DuckDB
  2.0 lets a schema hold other schemas. With one token of lookahead, the
  grammar cannot tell where the schemas of such a name end. A column with
  more parts is a field of a struct, as in `db.s.t.c.f`.
- A join on the right side of a join with no parentheses, as in
  `a JOIN b JOIN c ON x ON y`.
- `INTERVAL` as the name of a column, because `INTERVAL` starts an
  interval, as in `INTERVAL (x) DAYS`.
- `TRY_CAST` as the name of a column.
- A star in `ORDER BY` and `GROUP BY`, as in `ORDER BY *`. It costs about
  40 states.
- `SELECT * EXCEPT SELECT ...`, a set operation after a star with no
  `FROM`. The grammar reads `EXCEPT` after a star as the start of the
  columns that the star leaves out.
- A type with modifiers before a string, as in `DECIMAL(4,2) '1.23'`, and
  a cast after `IS NULL`, as in `x IS NULL::VARCHAR`.
- `//` before a comment with no space, as in `8//**/2`, which the lexer
  reads as `//` and `**`.
- A comma after the last item of a list, as in `GROUP BY a,`. The grammar
  takes it only after the rows of `VALUES` and their values, the columns
  of `SELECT`, the tables of `FROM`, a list in brackets and a list of
  names, because each such list costs parse states.

The grammar leaves out these forms of the statements that change rows or
the schema:

- `COLLATE` after the type of `ALTER COLUMN ... TYPE`, as in `TYPE VARCHAR
  COLLATE nocase`. It costs about 50 states.
- A table macro with more than one definition, when the query of a
  definition before a comma has no parentheses. A comma after such a query
  can continue the query, so the grammar takes the query of such a
  definition only in parentheses, as in `AS TABLE (SELECT 1), (a) AS TABLE
  SELECT a`.
- `OVERRIDING SYSTEM VALUE` and `OVERRIDING USER VALUE` of `INSERT`, which
  DuckDB reads and ignores, an alias after `TRUNCATE`, a name in quotes
  after `CONSTRAINT`, a dotted name of an option, as in `WITH (a.b = 1)`,
  and a comma after the last assignment of `UPDATE`. The documentation does
  not show them.
- `ALTER TYPE ... ADD VALUE` and `ALTER TYPE ... REMOVE VALUE`, which the
  tests of DuckDB use and the documentation does not show.

The grammar leaves out these forms of the other statements:

- A path of `ATTACH` that is a name or any other expression, as in
  `ATTACH x.path`. The grammar takes a string, a parameter, a function call,
  an expression in parentheses, and such values with an operator between
  them, as `docs/GRAMMAR.md` says.
- The options of `ATTACH TO EXTERNAL RESOURCE` before `AS`. The grammar
  takes them after the alias.
- The options of `COPY` with no parentheses, as in `COPY t TO 'f' CSV
  HEADER`, the form of PostgreSQL, and an option whose value holds the
  items of `ORDER BY`, as in `ORDER_BY (a DESC)`.
- `DEFAULT` as the value of an option, as in `EXPLAIN (FORMAT default)`.
- `DESCRIBE`, `SUMMARIZE` and `SHOW` in parentheses where a query can
  come, as in `CREATE VIEW v AS (SHOW TABLES)`. The grammar takes them in
  parentheses in `FROM`.
- `SET SCHEMA 'name'` and `LOAD ... AS alias`, which the tests of DuckDB
  use and the documentation does not show.

### Forms that the ClickHouse grammar leaves out

The ClickHouse grammar that xo writes (D127) reads each statement of the
SQL reference of ClickHouse. The grammar leaves out these forms of a
query:

- The names of the columns of a common table expression, as in `WITH t(a,
  b) AS (SELECT 1, 2)`. After `WITH t(`, the grammar cannot tell the
  columns from the arguments of a function `t`.
- The white space of Unicode, such as U+3000, between two tokens. It cost
  more than 1,000 parse states.
- `INTERVAL` with an expression that holds an operator, as in `INTERVAL
  number * 20 DAY`. The value is a number, a string, a name, a function
  call, a query parameter or an expression in parentheses.
- `SETTINGS` among the arguments of a table function, as in
  `generateRandom('x JSON', 1, SETTINGS max_json_depth = 4)`, because
  `Settings` names a column of `system.query_log`.
- `EXPLAIN` in parentheses as a value, as in `SELECT (EXPLAIN SYNTAX
  SELECT 1)`. It puts 12 more parse states in the large form. `EXPLAIN` in
  parentheses in `FROM` is a subquery.
- A column named `from` after an opening parenthesis, as in `SELECT (from
  IN (1))`, because a query in parentheses can start with `FROM`. The
  grammar reserves no word (D131), and where the keyword `FROM` can come,
  the word is the keyword. For the same reason, `SELECT a, from FROM t`
  reads `from` as the start of the clause `FROM`.
- The pipe operator `|>`, the composition of functions with `|`, `LIMIT
  AFTER`, `LIMIT UNTIL`, `STREAM`, the operators `~` and `!~` of
  PostgreSQL, `* ILIKE 'pattern'`, `VALUES` and `ARRAY[...]` of the
  dialect of Trino, the variables `@@name` of MySQL, and a star as a
  value, as in `[*, 1]` and `(*,).1`. The stateless tests of ClickHouse
  use them in a few files.
- A lambda after `APPLY` with no parentheses, as in `* APPLY x ->
  toString(x)`. After `APPLY x`, the upstream tool cannot tell the name of
  a function from the parameter of a lambda. `APPLY (x -> toString(x))`
  works.

The grammar leaves out these forms of the changes of data and schema:

- An expression as the value of a setting of `INSERT`, as in `INSERT INTO
  t SETTINGS a = 1 + 1 VALUES (1)`. A query can come after the settings,
  so the value is a literal or a name. Any expression cost about 1,050
  parse states.
- `PARTITION BY` after the table function of `INSERT`, as in `INSERT INTO
  FUNCTION s3(...) PARTITION BY a VALUES (1)`. After the value of
  `PARTITION BY`, an opening parenthesis can start the arguments of a
  function or the columns, and the grammar cannot tell them apart.
- `RETURNING` of `INSERT`, which is new in ClickHouse.
- `IN PARTITION` after the assignments of `UPDATE` and of `ALTER TABLE
  UPDATE`, as in `UPDATE t SET a = 1 IN PARTITION 2 WHERE 1`. `IN` after
  the value of an assignment starts the operator `IN`. `IN PARTITION`
  with more than one partition, as in `DELETE FROM t IN PARTITION 1, 2
  WHERE 1`.
- An expression with an operator and no parentheses in `CREATE INDEX`, as
  in `CREATE INDEX i ON t a + b TYPE minmax`. With no parentheses, the
  index takes a column or a function call.
- A column named `index`, `projection`, `constraint` or `primary` in the
  columns of `CREATE TABLE`. The word is the keyword that starts an
  element.
- `ON CLUSTER` after the columns of `CREATE VIEW`. It comes after the name
  of the view.
- `INNER ENGINE` of a window view. It starts with a word of a join, and
  the tool reports a conflict with a join after the query.
- `TO DISK` and `TO VOLUME` in a `TTL` after an interval with a string, as
  in `TTL d + INTERVAL '1' DAY TO DISK 'a'`, because `TO` after the unit
  starts a second unit, as in `INTERVAL '1:30' HOUR TO MINUTE`.
- `MODIFY QUERY` with other actions in one `ALTER TABLE`, a list of
  actions in parentheses, and `ADD ENUM VALUES` of `MODIFY COLUMN`.
- The clauses of the engine `TimeSeries`, such as `SAMPLES INNER COLUMNS`,
  `UNIQUE KEY`, `CODEC` of a subcolumn in the columns of a table, the
  options of MySQL in `CREATE TABLE`, such as `DEFAULT CHARSET`, `CREATE
  FUNCTION` with `LANGUAGE WASM`, and the casts in the arguments of a type,
  as in `AggregateFunction(quantile(0.5::Float64), Float64)`.

The grammar leaves out these forms of the other statements:

- A table or a column that has the name of a word of a command of
  `SYSTEM` or of a form of `SHOW`, as in `SYSTEM FLUSH LOGS logs`. The word
  is a keyword there.
- A clause of `DESCRIBE`, such as `FORMAT`, after a set operation, as in
  `DESCRIBE (SELECT 1) UNION ALL (SELECT 2) FORMAT TSV`, and an alias after
  a query in parentheses, as in `DESCRIBE (SELECT 1) AS s`. The clauses of
  `DESCRIBE` after any query put more than 400 more parse states in the
  large form (D133).
- The form of the limits of a quota that puts `MAX` after the name, as in
  `FOR 1 YEAR ERRORS MAX 1`, and `RESULT ROWS MAX`.
- `FOR` and a resource after a setting of a workload, as in `SETTINGS
  max_io_requests = 10 FOR disk_write`.
- An expression with an operator after `VALID FOR`, as in `VALID FOR
  INTERVAL 1 DAY + INTERVAL 1 HOUR`. The value is one interval.
- `EXPLAIN` of `OPTIMIZE`, because `optimize` names a setting of
  `EXPLAIN`, and `EXPLAIN` in parentheses after `EXPLAIN`.
- `REPLACE INTO` of MySQL. The SQL reference of ClickHouse does not show
  it.
- The statements of the other query languages of ClickHouse, such as KQL,
  PRQL and LogsQL.

### Forms that the Trino grammar leaves out

The Trino grammar that xo writes (D127) reads each statement of the SQL
documentation of Trino. The grammar leaves out these forms of a query:

- `RUNNING` and `FINAL` before a function call inside another expression,
  as in `MEASURES concat_ws('', RUNNING array_agg(x)) AS m`. The grammar
  takes them at the start of a measure and of a condition of `DEFINE`. A
  column named `final` or `running` breaks where they can start any
  function call.
- The JSON simplified accessor with a string after the dot, as in
  `j.'foo'`, and an item method after a path of three or more members, as
  in `j.o.qty.integer()`. `j.name.bigint()` works.
- A column named `interval`, `row` or `array` where an expression starts,
  because the word starts a literal or a constructor there.
- The precedence of the predicate `MATCH`. The grammar binds it more
  loosely than `AND` and `OR`, so `a AND r MATCH (q)` reads as `(a AND r)
  MATCH (q)`. Then `MATCH` after the condition of `WHERE` in `NEAREST`
  starts the clause `MATCH`.
- `COPARTITION` among the arguments of a table function, `OVERLAY` with
  `PLACING`, `DOUBLE PRECISION`, and names in backquotes. The
  documentation of Trino does not show them, and Trino refuses names in
  backquotes.
- The types `ARRAY<T>` and `MAP<K, V>` of earlier releases. The page of
  the types does not show them. One example of the SQL routines shows
  `map<varchar, bigint>`.

The grammar leaves out these forms of the other statements:

- A value with an operator after `DEFAULT` in a column, as in `c integer
  DEFAULT 1 + 1`. The value ends before an operator, so that `NOT NULL`
  after it is a part of the column. `DEFAULT (1 + 1)` works.
- A definition of a function with no `CREATE` and no `WITH`, as in
  `FUNCTION f() RETURNS integer RETURN 1`. The pages of the SQL routines
  show such definitions, but Trino takes them only after `CREATE` or
  `WITH`.

### Widen the generic SQL grammar

The second part of the generic SQL grammar that xo writes (D143) reads the
scripting, the pipe syntax and the other forms of the documentation of
Snowflake, BigQuery and Databricks. It leaves out these forms, because
each costs more parse states than it is worth today, or it needs an
external scanner. The maintainers decide which of them the grammar reads:

- The flow operator `->>` of Snowflake, as in `SHOW TABLES ->> SELECT *
  FROM $1`. It cost about 230 parse states and 23 large states, because
  each state where a statement ends took the new token.
- `FULL`, `LEFT` and `INNER` before a set operation, and `OUTER` after
  them, as in `FULL OUTER UNION ALL BY NAME` of BigQuery. One token for
  the words cost about 1,700 parse states. The words of a join need several
  conflicts that the parser solves at run time.
- `PIVOT` and `UNPIVOT` as operators of the pipe syntax. They cost about
  85 parse states.
- The comments of Databricks that nest. They need an external scanner,
  `src/scanner.c` and its port `scanner.go`.

### Write small grammars for the code blocks of Markdown

blitz, the Markdown renderer of xo, has a hook that highlights a fenced
code block. The hook gets the first word of the info string, such as `sh`,
`yml` or `rust,ignore`, and the code. The maintainer asked on 2026-11-12 for a
list, most used first, of the languages that GitHub highlights, so that xo can
write a clean, small grammar for each one that uses little memory.
xo writes a small grammar for each language, also for a language that has a
fixture, in a module with another name, such as `grammars/shell` next to
`grammars/bash` (D145). The package `fence` maps a fence word to the name of
a language (D146). The `parser.go` of a small grammar is at most 1 MB
(D147). On 2026-12-18, xo wrote the package `fence` and the 15 small
grammars of tier 1, and the command `transit` took them (D157). On the same
day, xo wrote the 21 small grammars of tier 2 (D158) and the 28 small
grammars of tier 3 (D159). On 2026-12-19, xo wrote the 35 small grammars
of the first batch of tier 4 (D167), and on 2026-12-25 the 40 of the second
batch (D169) and the 40 of the third batch (D173). The rest of tier 4 is not
done.

GitHub finds the language of a fence in `languages.yml` of
`github-linguist/linguist`. It matches the word with the name, an alias or
an extension of a language. A language highlights when it has a `tm_scope`
that is not `none`. On 2026-11-12, 782 of the 845 languages of that file
have one. GitHub colors a few dozen of them with tree-sitter, and the others
with TextMate grammars.

No count of fence words on GitHub exists. The order below comes from two
models, GPT and Gemini, on 2026-11-12, which gave almost the same list from
the Octoverse rankings and the usual content of a README. The fences in the
documents of the xo repositories agree at the top: `sh` and `bash` 402,
`go` 142, `text` and `txt` 27, `sql` 10, `yaml` 4, `powershell` 3, `json`
2 and `dot` 1. Treat the order inside a tier as a guess.

Each row names the language of Linguist, the fence words that matter
besides the name, and what transit has today. "Fixture" is a grammar of
another repository that transit compares with the C runtime. "xo" is a
grammar that xo writes. "None" is no grammar.

Tier 1. These languages are in most READMEs:

| Order | Language | Fence words | transit today |
| --- | --- | --- | --- |
| 1 | Shell | `sh`, `bash`, `shell`, `zsh` | xo `shell`, 84 KB, and fixture `bash` |
| 2 | ShellSession | `console`, `shell-session` | xo `shellsession`, 7 KB |
| 3 | JSON | `json`, `jsonc`, `jsonl` | xo `jsonlite`, 12 KB, and fixture `json` |
| 4 | YAML | `yaml`, `yml` | xo `yaml`, 40 KB |
| 5 | JavaScript | `js`, `javascript`, `jsx`, `node` | xo `javascriptlite`, 44 KB, and fixture `javascript` |
| 6 | Python | `py`, `python` | xo `pythonlite`, 42 KB, and fixture `python` |
| 7 | TypeScript | `ts`, `typescript`, `tsx` | xo `typescriptlite`, 44 KB, and fixtures `typescript` and `tsx` |
| 8 | HTML | `html`, `xhtml` | xo `htmllite`, 16 KB, and fixture `html` |
| 9 | CSS | `css` | xo `css`, 26 KB |
| 10 | Markdown | `md`, `markdown` | xo `markdown`, 59 KB |
| 11 | SQL | `sql` | xo `sql`, 2.5 MB, and the dialects |
| 12 | Dockerfile | `dockerfile`, `containerfile` | xo `dockerfile`, 25 KB |
| 13 | Go | `go`, `golang` | xo `golite`, 21 KB, and fixture `go` |
| 14 | Diff | `diff`, `patch` | xo `diff`, 18 KB |
| 15 | TOML | `toml` | xo `toml`, 17 KB |
| 16 | XML | `xml`, `svg`, `xsd` | xo `xml`, 23 KB |

Tier 2. These languages are common in the documents of a project:

| Order | Language | Fence words | transit today |
| --- | --- | --- | --- |
| 17 | Rust | `rust`, `rs` | xo `rustlite`, 28 KB, and fixture `rust` |
| 18 | Java | `java` | xo `javalite`, 33 KB, and fixture `java` |
| 19 | C# | `cs`, `csharp` | xo `csharp`, 64 KB |
| 20 | C++ | `cpp`, `c++` | xo `cpplite`, 56 KB, and fixture `cpp` |
| 21 | C | `c`, `h` | xo `clite`, 38 KB, and fixture `c` |
| 22 | PHP | `php` | xo `phplite`, 52 KB, and fixture `php` |
| 23 | Ruby | `ruby`, `rb` | xo `rubylite`, 95 KB, and fixture `ruby` |
| 24 | PowerShell | `powershell`, `ps1`, `pwsh` | xo `powershell`, 40 KB |
| 25 | Makefile | `makefile`, `make` | xo `makefile`, 54 KB |
| 26 | INI | `ini`, `conf`, `cfg` | xo `ini`, 7 KB |
| 27 | Kotlin | `kotlin`, `kt` | xo `kotlin`, 29 KB |
| 28 | Swift | `swift` | xo `swift`, 34 KB |
| 29 | HCL | `hcl`, `terraform`, `tf` | xo `hcl`, 36 KB |
| 30 | GraphQL | `graphql`, `gql` | xo `graphqllite`, 18 KB, and fixture `graphql` |
| 31 | Nginx | `nginx` | xo `nginx`, 14 KB |
| 32 | Protocol Buffer | `proto`, `protobuf` | xo `protobuf`, 20 KB |
| 33 | Lua | `lua` | xo `lua`, 24 KB |
| 34 | Batchfile | `bat`, `cmd` | xo `batchfile`, 55 KB |
| 35 | Dotenv, Git Config, Ignore List | `env`, `gitconfig`, `gitignore` | xo `dotenv`, `gitconfig` and `gitignore`, 7 to 12 KB |

Tier 3. These languages are less common:

| Order | Language | Fence words | transit today |
| --- | --- | --- | --- |
| 36 | Dart | `dart` | xo `dart`, 44 KB |
| 37 | R | `r` | xo `r`, 24 KB |
| 38 | Scala | `scala` | xo `scala`, 38 KB |
| 39 | CMake | `cmake` | xo `cmake`, 21 KB |
| 40 | Mermaid | `mermaid` | xo `mermaid`, 36 KB |
| 41 | TeX | `latex`, `tex` | xo `tex`, 49 KB |
| 42 | Perl | `perl`, `pl` | xo `perl`, 154 KB |
| 43 | Elixir | `elixir`, `ex` | xo `elixir`, 40 KB |
| 44 | Groovy and Gradle | `groovy`, `gradle` | xo `groovy`, 43 KB |
| 45 | HTTP | `http` | xo `http`, 25 KB |
| 46 | Regular Expression | `regex` | xo `regex`, 19 KB |
| 47 | CSV | `csv`, `tsv` | xo `csv`, 8 KB |
| 48 | SCSS, Less | `scss`, `less` | xo `scss`, 31 KB, and `less`, 41 KB |
| 49 | Vue, Svelte | `vue`, `svelte` | xo `vue`, 23 KB, and `svelte`, 27 KB |
| 50 | Solidity | `solidity`, `sol` | xo `solidity`, 38 KB |
| 51 | Haskell | `haskell`, `hs` | xo `haskell`, 26 KB |
| 52 | Graphviz (DOT) | `dot`, `gv` | xo `dot`, 15 KB |
| 53 | Objective-C | `objc` | xo `objc`, 43 KB |
| 54 | Zig, Nix, OCaml, Erlang, F#, Clojure, Julia | the names | xo `zig`, `nix`, `ocaml`, `erlang`, `fsharp`, `clojure` and `julia`, 22 to 53 KB |
| 55 | Assembly | `asm`, `nasm` | xo `asm`, 16 KB |

Tier 4 holds the other languages of `languages.yml` that have a
`tm_scope`. The first batch holds the languages of tier 4 that are most
common in the documents of a project (D167). The second batch, from row 91,
holds the next 40 (D169). The third batch, from row 131, holds 40 more
(D173). Add another language when a consumer asks for it.

| Order | Language | Fence words | transit today |
| --- | --- | --- | --- |
| 56 | CoffeeScript | `coffeescript`, `coffee`, `coffee-script`, `iced` | xo `coffeescript`, 43 KB |
| 57 | Crystal | `crystal`, `cr` | xo `crystal`, 56 KB |
| 58 | Nim | `nim`, `nims`, `nimble` | xo `nim`, 31 KB |
| 59 | D | `d`, `dlang` | xo `d`, 42 KB |
| 60 | Gleam | `gleam` | xo `gleam`, 20 KB |
| 61 | Visual Basic .NET | `vbnet`, `vb.net`, `vb` | xo `vbnet`, 67 KB |
| 62 | VBA | `vba` | xo `vba`, 42 KB |
| 63 | Pascal | `pascal`, `delphi`, `objectpascal` | xo `pascal`, 36 KB |
| 64 | Fortran and Fortran Free Form | `fortran`, `f90`, `fortran-free-form` | xo `fortran`, 51 KB |
| 65 | MATLAB | `matlab`, `octave` | xo `matlab`, 26 KB |
| 66 | Scheme and Racket | `scheme`, `racket`, `scm`, `rkt` | xo `scheme`, 34 KB |
| 67 | Common Lisp | `commonlisp`, `lisp`, `common-lisp`, `cl` | xo `commonlisp`, 65 KB |
| 68 | Emacs Lisp | `elisp`, `cask`, `eask`, `emacs` | xo `elisp`, 40 KB |
| 69 | Prolog | `prolog` | xo `prolog`, 16 KB |
| 70 | Raku | `raku`, `perl6`, `perl-6`, `rakumod` | xo `raku`, 56 KB |
| 71 | Vim script | `vimscript`, `vim`, `viml`, `nvim` | xo `vimscript`, 20 KB |
| 72 | fish | `fish` | xo `fish`, 19 KB |
| 73 | Nushell | `nushell`, `nu-script`, `nushell-script`, `nu` | xo `nushell`, 20 KB |
| 74 | Awk | `awk`, `gawk`, `mawk`, `nawk` | xo `awk`, 19 KB |
| 75 | Tcl | `tcl`, `sdc`, `xdc` | xo `tcl`, 16 KB |
| 76 | GLSL | `glsl`, `vert`, `frag`, `geom` | xo `glsl`, 33 KB |
| 77 | Verilog and SystemVerilog | `verilog`, `systemverilog`, `sv`, `svh` | xo `verilog`, 75 KB |
| 78 | VHDL | `vhdl`, `vhd` | xo `vhdl`, 41 KB |
| 79 | Thrift | `thrift` | xo `thrift`, 20 KB |
| 80 | Prisma | `prisma` | xo `prisma`, 17 KB |
| 81 | Jinja | `jinja`, `django`, `html+django`, `html+jinja` | xo `jinja`, 30 KB |
| 82 | Handlebars | `handlebars`, `hbs`, `htmlbars` | xo `handlebars`, 19 KB |
| 83 | Liquid | `liquid` | xo `liquid`, 20 KB |
| 84 | Twig | `twig` | xo `twig`, 35 KB |
| 85 | Sass | `sass` | xo `sass`, 31 KB |
| 86 | Gherkin | `gherkin`, `cucumber`, `feature`, `story` | xo `gherkin`, 25 KB |
| 87 | Jsonnet | `jsonnet`, `libsonnet` | xo `jsonnet`, 21 KB |
| 88 | Starlark | `starlark`, `bazel`, `bzl` | xo `starlark`, 31 KB |
| 89 | reStructuredText | `rst`, `restructuredtext` | xo `rst`, 36 KB |
| 90 | Elm | `elm` | xo `elm`, 22 KB |
| 91 | Pug | `pug`, `jade` | xo `pug`, 48 KB |
| 92 | Haml | `haml` | xo `haml`, 30 KB |
| 93 | Slim | `slim` | xo `slim`, 40 KB |
| 94 | Blade | `blade` | xo `blade`, 45 KB |
| 95 | Astro | `astro` | xo `astro`, 27 KB |
| 96 | MDX | `mdx` | xo `mdx`, 74 KB |
| 97 | Mustache | `mustache` | xo `mustache`, 13 KB |
| 98 | Smarty | `smarty`, `tpl` | xo `smarty`, 22 KB |
| 99 | HTML+Razor | `razor`, `cshtml`, `html+razor` | xo `razor`, 145 KB |
| 100 | Stylus | `stylus`, `styl` | xo `stylus`, 76 KB |
| 101 | WGSL | `wgsl` | xo `wgsl`, 23 KB |
| 102 | HLSL | `hlsl` | xo `hlsl`, 45 KB |
| 103 | Metal | `metal`, `msl` | xo `metal`, 43 KB |
| 104 | Cuda | `cuda` | xo `cuda`, 66 KB |
| 105 | WebAssembly | `webassembly`, `wasm`, `wat`, `wast` | xo `webassembly`, 32 KB |
| 106 | Bicep | `bicep` | xo `bicep`, 36 KB |
| 107 | CUE | `cue` | xo `cue`, 52 KB |
| 108 | KDL | `kdl` | xo `kdl`, 20 KB |
| 109 | Just | `just`, `justfile` | xo `just`, 56 KB |
| 110 | Meson | `meson` | xo `meson`, 20 KB |
| 111 | Puppet | `puppet` | xo `puppet`, 47 KB |
| 112 | Open Policy Agent | `rego`, `open-policy-agent` | xo `rego`, 21 KB |
| 113 | Nextflow | `nextflow`, `nf` | xo `nextflow`, 51 KB |
| 114 | Java Properties | `properties`, `java-properties` | xo `properties`, 9 KB |
| 115 | Ninja | `ninja` | xo `ninja`, 17 KB |
| 116 | Ada | `ada`, `ada95`, `ada2005` | xo `ada`, 33 KB |
| 117 | COBOL | `cobol` | xo `cobol`, 92 KB |
| 118 | ABAP | `abap` | xo `abap`, 80 KB |
| 119 | Apex | `apex` | xo `apex`, 50 KB |
| 120 | GDScript | `gdscript`, `gd` | xo `gdscript`, 32 KB |
| 121 | Haxe | `haxe`, `hx` | xo `haxe`, 29 KB |
| 122 | V | `v`, `vlang` | xo `v`, 35 KB |
| 123 | Odin | `odin`, `odinlang` | xo `odin`, 28 KB |
| 124 | ReScript | `rescript`, `res` | xo `rescript`, 41 KB |
| 125 | PureScript | `purescript`, `purs` | xo `purescript`, 25 KB |
| 126 | AsciiDoc | `asciidoc`, `adoc` | xo `asciidoc`, 105 KB |
| 127 | Org | `org` | xo `org`, 89 KB |
| 128 | Typst | `typst`, `typ` | xo `typst`, 53 KB |
| 129 | BibTeX | `bibtex`, `bib` | xo `bibtex`, 18 KB |
| 130 | PlantUML | `plantuml`, `puml` | xo `plantuml`, 115 KB |
| 131 | Standard ML | `sml`, `standard-ml` | xo `standardml`, 27 KB |
| 132 | Fennel | `fennel`, `fnl` | xo `fennel`, 33 KB |
| 133 | Forth | `forth`, `fth` | xo `forth`, 84 KB |
| 134 | Smalltalk | `smalltalk`, `squeak` | xo `smalltalk`, 57 KB |
| 135 | Wolfram Language | `wolfram`, `mathematica`, `mma` | xo `wolfram`, 91 KB |
| 136 | Lean 4 | `lean`, `lean4` | xo `lean`, 64 KB |
| 137 | Rocq Prover | `rocq`, `coq` | xo `rocq`, 58 KB |
| 138 | Agda | `agda` | xo `agda`, 36 KB |
| 139 | Idris | `idris`, `idr` | xo `idris`, 35 KB |
| 140 | TLA | `tla` | xo `tla`, 55 KB |
| 141 | AppleScript | `applescript`, `osascript` | xo `applescript`, 65 KB |
| 142 | AutoHotkey | `autohotkey`, `ahk` | xo `autohotkey`, 62 KB |
| 143 | VBScript | `vbscript`, `vbs` | xo `vbscript`, 29 KB |
| 144 | ActionScript | `actionscript`, `as3` | xo `actionscript`, 30 KB |
| 145 | SAS | `sas` | xo `sas`, 79 KB |
| 146 | Hack | `hack`, `hhi` | xo `hack`, 55 KB |
| 147 | Vala | `vala` | xo `vala`, 48 KB |
| 148 | Luau | `luau` | xo `luau`, 31 KB |
| 149 | Mojo | `mojo` | xo `mojo`, 46 KB |
| 150 | Hare | `hare`, `ha` | xo `hare`, 32 KB |
| 151 | OpenCL | `opencl` | xo `opencl`, 54 KB |
| 152 | LLVM | `llvm`, `ll` | xo `llvm`, 89 KB |
| 153 | Unix Assembly | `gas`, `unix-assembly` | xo `gas`, 27 KB |
| 154 | Linker Script | `linker-script`, `ld`, `lds` | xo `linkerscript`, 64 KB |
| 155 | OpenSCAD | `openscad`, `scad` | xo `openscad`, 18 KB |
| 156 | FreeMarker | `freemarker`, `ftl` | xo `freemarker`, 35 KB |
| 157 | Velocity Template Language | `velocity`, `vtl` | xo `velocity`, 30 KB |
| 158 | Java Server Pages | `jsp`, `java-server-pages` | xo `jsp`, 18 KB |
| 159 | HTML+EEX | `heex`, `eex`, `html+eex` | xo `heex`, 30 KB |
| 160 | Go Template | `go-template`, `gotmpl` | xo `gotemplate`, 15 KB |
| 161 | Wikitext | `wikitext`, `mediawiki` | xo `wikitext`, 86 KB |
| 162 | Roff | `roff`, `man`, `troff`, `groff` | xo `roff`, 53 KB |
| 163 | Textile | `textile` | xo `textile`, 105 KB |
| 164 | Gettext Catalog | `po`, `pot` | xo `po`, 24 KB |
| 165 | Pod | `pod` | xo `pod`, 61 KB |
| 166 | jq | `jq` | xo `jq`, 17 KB |
| 167 | ApacheConf | `apache`, `apacheconf` | xo `apacheconf`, 46 KB |
| 168 | ANTLR | `antlr`, `g4` | xo `antlr`, 33 KB |
| 169 | EBNF | `ebnf` | xo `ebnf`, 22 KB |
| 170 | Cap'n Proto | `capnp` | xo `capnp`, 15 KB |

Notes for the work:

1. `text`, `txt` and `plaintext` stay plain. They need no grammar.
2. A fence of Markdown holds other fences, and a fence of HTML holds
   `<script>` and `<style>`. These need the injections of `inject`. A
   fence of ShellSession needs the grammar of Shell for its prompt lines.
3. A small grammar for highlighting can be lenient, as the generic SQL
   grammar is (D143). It needs the tokens and the common forms, not every
   rule of the language.
4. The size of `parser.go` above is a rough measure of memory. The
   fixtures of C++, Ruby, Shell and Rust are the largest that a fence of
   Markdown is likely to use.
5. blitz asked for one table, built from the names, aliases and
   extensions of `languages.yml`, that maps a fence word to a grammar, with
   the step that lowercases the word and cuts it at `,`, `{` and a space.
   rline, usql and blitz can share it. D146 puts it in the package
   `fence`, which returns the name of a language.
6. `fence.Lookup` finds no language for `h`, because C, C++ and
   Objective-C tie on it in Linguist. It finds none for `shell-session`
   either, because Linguist has no such alias. The command `transit` has
   `shell-session` as an alias of `shellsession`.

### The forms that the small grammars of tier 1 leave out

D147 asks for this list. A form here does not stop the highlighting of the
rest of a text. Add a form to a grammar when a consumer needs it and the
grammar stays under 1 MB.

- `shell`: a heredoc with a delimiter other than `EOF`, `EOT`, `END`,
  `EOL`, `EOM` and `HEREDOC`, and a heredoc body that ends at a known
  delimiter that is not its own. The inside of backquotes. The nesting of
  `if`, `while` and `for` blocks. A case pattern that starts with `(`.
  `${#}` and `${!}`. The joining of the parts of an argument. A `#` in a
  word after an expansion. `$"..."` strings, the syntax of zsh only, and
  `coproc` bodies.
- `shellsession`: the prompts of PowerShell and Windows, `>>>` prompts, and
  a `$` with no space after it. A string that one command leaves open runs
  into the next commands.
- `jsonlite`: strings over several lines of JSON5, a strict reading of the
  odd number forms of JSON5, and a stray closing bracket at the top.
- `yaml`: the nesting by indentation, quoted scalars over several lines,
  the forms of YAML 1.1 such as `yes` and `0755`, timestamps, a block scalar
  indented more than 24 spaces, and the indentation indicator of a block
  scalar.
- `javascriptlite` and `typescriptlite`: a regular expression after `)`, as
  in `if (x) /re/.test(s)`, and a division after `x++`. The insertion of
  semicolons at a line break. The matching of a JSX closing tag. JSX
  generic components. In `typescriptlite`, a generic arrow function and the
  old type assertion `<T>x`, which read as JSX, and a node for type
  arguments. A query pattern that starts with a bare name and has no parent
  node took seconds to compile in these flat grammars, so the queries avoid
  that form.
- `pythonlite`: blocks and statements, because a line break and the
  indentation are white space. The soft keyword `type` and the `_` of
  `case _`. A node for a format spec of an f-string, and the raw f-string.
  A docstring is a plain string.
- `htmllite`: processing instructions and CDATA, an entity inside an
  attribute value, and the tree of matched elements. Every script goes to
  `javascriptlite`, whatever its `type`.
- `css`: the structure of a complex selector, namespace selectors,
  `U+` ranges, the recovery from a bad string or URL, the syntax of SCSS and
  Less, and a custom property whose value holds a block.
- `markdown`: indented code blocks, the nesting and the continuation lines
  of a list item, paragraphs over several lines, HTML blocks over several
  lines, emphasis inside emphasis or over several lines, link labels with
  nested brackets, front matter, footnotes, math, hard line breaks, and a
  fenced code block inside a block quote. The flanking rules of CommonMark
  are approximated.
- `dockerfile`: the escape character of `# escape=`, heredocs in `COPY` and
  `ADD`, a heredoc after a command, a comment line inside a continued
  instruction, and the structure of each instruction.
- `golite`: statements and blocks. Only the first name of a group in
  `type ( ... )` is a type definition. Struct field names, labels, the type
  of a composite literal, a type after `*`, a qualified type and the type in
  `var x T` are not found.
- `diff`: the counting of hunk lines, so a removed line whose text starts
  with `-- ` reads as a header, and the data after `GIT binary patch`.
- `toml`: one pair on each line, the escapes of a string over several
  lines, and the checks of keys, values, dates and times.
- `xml`: the structure of the declarations of a DTD, the matching of tags,
  and the exact classes of the characters of a name.

### The forms that the small grammars of tier 2 leave out

D147 asks for this list, as for tier 1.

- `clite` and `cpplite`: a directive is not read to the end of its line, so
  `#x` in a macro body reads as a directive. The name that `typedef` makes,
  labels, a `//` comment that goes on after `\`, and a function name after
  `*`. In `cpplite`, the angle brackets of a template are operators, only
  common std types and capitalized names after `::` are types, a raw string
  with a delimiter can end early, and `final` and `override` are keywords in
  every place.
- `csharp`: contextual keywords, such as the words of LINQ, are keywords in
  every place. Generic angle brackets are operators. An attribute is found
  only when its name starts with a capital letter. A raw string with four
  or more quotes, `$$"""`, the XML of a doc comment, and the parameters of a
  lambda or with a generic type.
- `javalite`: the words of a module declaration and `when`, generic angle
  brackets, the parts of a package name after the third, Javadoc tags, and
  the parameters of a lambda.
- `rustlite`: raw strings with more than 3 `#`, block comments nested more
  than 3 deep, a float such as `1.`, statements and items, the parameters of
  a closure and of a generic function, generic parameters as types, and
  lowercase path segments as modules.
- `kotlin`: statements and declarations, a number such as `.5`, extra
  quotes before the closing `"""`, comments nested more than 3 deep, the soft
  keywords that programs also use as names, and the first parameter of a
  lambda with several parameters.
- `swift`: statements and declarations, regex literals, custom operators,
  raw strings with more than 3 `#`, interpolation and escapes in a raw
  string, and comments nested more than 3 deep. Argument labels in a call are
  parameters.
- `phplite`: heredocs with a delimiter that the grammar does not know,
  interpolation in a heredoc, `$var->prop` and `$var[0]` in a string,
  keywords in capitals, a plain text template that does not start with `<`,
  and `@function.method` for a method name.
- `rubylite`: heredocs with a delimiter that the grammar does not know, two
  heredocs on one line, interpolation in a heredoc, a regex or a percent
  literal, nested delimiters in a percent literal, a regex after a name with
  no parentheses, `?a` and `__END__`, hash keys in capitals, and the
  parameters of a `def` with no parentheses.
- `lua`: long brackets of level 5 and up, an unclosed `--[[`, `;` between
  the fields of a table, and a function name with more than one `.` or `:`.
- `powershell`: the structure of statements, a here-string that ends at a
  `"@` inside a line, `*.ps1`, labels, and `$x.Name` in a string.
- `batchfile`: the joining of the parts of an argument, `2>` in the text of
  `echo`, a `)` in the text of `echo`, a variable with a space in its name,
  an unclosed quote, and the command of `for /f`.
- `makefile`: the matching of `if` and `endif`, the body of `define`, make
  references in a recipe, `.RECIPEPREFIX`, archive members, and a target
  with a colon in it.
- `ini`: a comment after a value with no quotes, values over several lines,
  and the forms of Java properties.
- `dotenv`: the form `KEY: value`, a variable named `export`, and the parts
  of `${X:-default}`.
- `gitconfig`: the check of a variable name, and the meaning of include
  paths and of `[includeIf]`.
- `gitignore`: the trimming of trailing spaces, and a `\` at the end of a
  line.
- `nginx`: the names and the form of each directive, a variable inside
  text, a regex with no `~` before it, a map key such as `~^foo`, and Lua
  blocks.
- `hcl`: the precedence of each operator, heredocs with a delimiter that the
  grammar does not know, interpolation in a heredoc, provider functions, a
  call with a space before `(`, and the JSON form of HCL.
- `protobuf`: the structure of statements, option values in the text format
  beyond `key: value`, and the body of a `group` field.
- `graphqllite`: the structure of each definition, `implements A, B` with
  commas, and an anonymous query right after a definition with no block.

### The forms that the small grammars of tier 3 leave out

D147 asks for this list, as for tier 1 and tier 2.

- `scss`: nested properties such as `font: { family: x }`, interpolation
  inside a string, module variables such as `config.$x`, a property name
  with an interpolation in it, and the indented syntax of Sass. `@else if`
  reads as `@else` and the word `if`.
- `less`: interpolation inside a string and in a selector such as
  `.a-@{x}-b`, `%()` and JavaScript in backquotes, an at-rule whose prelude
  starts with a colon, a mixin call with no semicolon, and `@detached();`,
  which reads as an at-rule.
- `vue`: `lang` on `<template>`, custom blocks such as `<i18n>`, an
  interpolation that holds `}}`, and TypeScript in the expressions of a
  template, which always go to `javascriptlite`.
- `svelte`: braces nested more than two deep or inside a string, and
  TypeScript in the expressions of the markup. `{#if}` is not matched with
  `{/if}`.
- `scala`: comments nested more than three deep, XML literals, the quotes
  and splices of Scala 3, and the type of a generic call such as
  `f[T](x)`. The soft keywords, such as `open`, are keywords in every place.
- `groovy`: a slashy string over several lines, substitution in a slashy
  string, `non-sealed`, `!in` and `!instanceof`, and a command call whose
  argument is not a string, a number, a closure or `name:`.
- `dart`: generic angle brackets, which are operators, nested doc
  comments, and the built-in identifiers such as `get` and `on`, which are
  keywords in every place.
- `objc`: a directive is not read to the end of its line, the `#` and `##`
  of a macro, Objective-C++, and the `^` of a block, which is an operator.
- `haskell`: the layout rule, Template Haskell splices, quasi-quotes,
  string gaps, MagicHash, and a comment opener next to a brace, such as
  `{{-`.
- `ocaml`: the ids of `{id|...|id}` are not compared, `{%ext|...|}`, a
  string inside a comment, and the form `let%ext`.
- `elixir`: `x::binary`, quoted keys such as `"a": 1`, operator atoms such
  as `:+`, interpolation inside a sigil, and delimiters nested more than one
  deep.
- `erlang`: the triple-quoted strings and the sigils of OTP 27.
- `clojure`: the form of each special form, and the forms inside `#_`,
  which keep their colors.
- `julia`: the blocks and their `end`, an operator next to another, such as
  `x=-1`, interpolation in a prefixed string such as `r"..."`, and `$` in a
  command string.
- `r`: the end of an expression, `[[`, raw strings with three or more
  dashes, and formulas.
- `nix`: a path with `${...}` in it, and a string key such as `"d" = 1`.
- `zig`: the parameters of a capture `|x, y|`, the placeholders of a format
  string, and `x:u32` with no space, which reads as a label.
- `solidity`: Yul beyond `let`, `:=` and `leave`, the tags of NatSpec, the
  escapes of hex and Unicode strings, and `type X is ...`.
- `asm`: the instruction set of each machine, MASM `@@` labels, `1b` and
  `1f`, and `!` comments.
- `perl`: the rest of the line after the start of a heredoc, which is one
  token, heredocs with a delimiter that the grammar does not know,
  interpolation in `qq`, a heredoc and a regex, `?pat?`, formats, `try`,
  `class` and the file tests such as `-e`. `CONST / 2` reads a regex.
- `tex`: the matching of `\begin` and `\end`, math environments such as
  `equation`, the optional argument of a command in math, catcodes, the
  parameters of `\def`, and the language of `lstlisting`.
- `mermaid`: the syntax of each kind of diagram, front matter, and the
  indentation of a mindmap and a timeline.
- `dot`: the structure of statements, a string joined with `+`, and HTML
  strings nested more than six deep.
- `csv`: a TSV row that holds a comma, a trailing empty field, and the
  header row, which is not marked. A first value that starts with `#` reads
  as a comment.
- `cmake`: the matching of `if` and `endif`, an unquoted argument such as
  `a${b}c` as one node, and brackets with four or more `=`.
- `http`: a line of a body that starts with `HTTP/` or with a method,
  comments inside a body, file references such as `< ./file`, multipart
  parts and HTTP/2 pseudo-headers.
- `regex`: alternation as a node, `\Q...\E`, the comments of `(?x)`,
  recursion such as `(?1)`, nested sets, and `]` as the first character of
  a set.
- `fsharp`: nested `(* *)` comments, `$$"""` strings, the float `1.`,
  indentation, and the structure of each declaration.

### The forms that the small grammars of tier 4 leave out

D147 asks for this list, as for the other tiers.

- `coffeescript`: the indentation, so a block is a list of items like the
  others, the comments and the interpolations in a regular expression
  between `///` and `///`, and the JSX of CSX. A regular expression after a
  name and a space, as in `split /,/`, is a division. A key that starts
  with a capital letter, as in `Foo: 1`, is a name and a colon, and
  `obj::method` is a key and a colon. A line that starts with `###` and
  has no closing `###` reads as two comments.
- `crystal`: a heredoc, as in `<<-EOS`, whose body reads as items, nested
  delimiters in a percent literal, as in `%w(a (b))`, the macro variables
  and the macro expressions in a string, and the escape sequences in a
  character. A regular expression after a name and a space, as in
  `puts /a/`, is a division. The pointer and proc types, as in `Int32*` and
  `Int32 -> Nil`, read as operators. A key of a named tuple that starts
  with a capital letter, as in `{Foo: 1}`, is a constant and a colon.
- `nim`: the indentation, a nested comment `#[ #[ ]# ]#`, which ends at the
  first `]#`, an operator with Unicode characters, and the style of a name,
  which the highlight query compares as it is written. A generalized raw
  string, as in `fmt"a\n"`, is a name and a string, and `r"""a"""` is a
  name and a string in triple quotes. Only the name of a generic
  procedure, as in `proc f[T](x: T)`, is a function.
- `d`: a nested comment `/+ /+ +/ +/`, which ends at the first `+/`, the
  delimited strings and the token strings, as in `q"(text)"` and
  `q{a + b}`, which read as a name and items, the statements of an `asm`
  block, and the special token sequences, as in `#line 10`. The parameters
  of a function and of a template are names. A function whose type is not
  a name or a basic type, as in `int[] f()`, reads as a call. A basic type
  after `!`, as in `to!string(x)`, is a type and a group.
- `gleam`: the segments of a bit array, as in `<<x:size(8)>>`, which read
  as operators, names and calls, nested comments, and the checks of the
  compiler on strings and numbers. Only the first name of a module path,
  as in `gleam/option`, is a module. A function of a module with no call,
  as in `|> io.debug`, is a member. The label of an argument, as in
  `fn f(with name: Int)`, is the parameter.
- `vbnet`: XML literals and XML axis properties, and the type characters
  `&`, `!`, `#` and `@` on a name. Only `$` and `%` are read, as in
  `Left$`. In an attribute such as `<Serializable>`, the angle brackets are
  operators. The LINQ words, such as `Order By` and `Group`, are names, and
  the words that are keywords only in some places, such as `Async` and
  `From`, are keywords in every place. A name on the line after `End Sub`
  reads as the name of a procedure, because a line break is white space. A
  named argument such as `name:=value` has no capture of its own.
- `vba`: the header of a class or a form, such as `VERSION 1.0 CLASS`,
  which reads as items, the type characters `&`, `!`, `#` and `@` on a
  name, and the statements of the files, such as `Line Input`, whose words
  other than `For` and `As` are names. A label of a line, such as
  `Handler:`, is a name and a colon. A file number such as `#1` is read
  only when no `#` comes later on the line. A name on the line after
  `End Sub` reads as the name of a procedure.
- `pascal`: the body of an `asm` block, which reads as Pascal items,
  comments that nest, and the strings of Delphi 12 in `'''`. Generic angle
  brackets, as in `TList<Integer>`, are operators. The directives that a
  program also uses as names, such as `read` and `index`, are names. In a
  `case` statement, a name after the colon of a label, as in `1: Foo;`,
  reads as a type. Only the first name after `uses` is a module.
- `fortran`: the columns of the fixed form, the debug lines that start with
  `D`, and a string that goes on to the next line with `&`. A `C` line is
  code when the next character can follow a name, as in `c = 1`, and text
  after column 72 is code. A literal before a dotted operator, as in
  `1.eq.x`, reads as the number `1.` and a name. The words in the list of
  keywords, such as `result`, are keywords in every place. The descriptors
  of `FORMAT`, such as `F10.2`, read as names and numbers.
- `matlab`: the command syntax, as in `hold on`, whose words are names, a
  block comment `%{ %}` that nests or that has text on the line of `%{`,
  and the escapes in a string of Octave in double quotes. A string in
  single quotes right after a name, as in `a'x'`, reads as a transpose. The
  words of a class, such as `methods`, are keywords in every place, and
  `end` in an index, as in `a(end)`, is a keyword.
- `scheme`: the form of each special form, a block comment `#| |#` that
  nests, which ends at the first `|#`, the forms inside `#;`, which keep
  their colors, the here strings `#<<` of Racket, `#reader`, and the
  at-expressions of Scribble.
- `commonlisp`: the form of each special form and of `loop`, whose words
  such as `for` and `collect` are symbols, a block comment `#| |#` that
  nests, which ends at the first `|#`, a special form in mixed case such as
  `Defun`, the reader macros that a program defines, and a symbol with bars
  inside it, such as `a|b c|d`.
- `elisp`: the form of each special form, the text properties of a string,
  as in `#("text" 0 4 (face bold))`, which the grammar does not read, the
  shorthands of a symbol, and `#@` and `#$` of a compiled file.
- `prolog`: the priority of the operators, an operator that a program
  defines with `op/3`, a block comment that nests, an end `.` that a `%`
  follows with no space, the digit groups of SWI-Prolog such as `1 000 000`,
  and the dicts of SWI-Prolog, such as `_{a: 1}`. A word that is an
  operator, such as `is` or `mod`, is an atom, and the highlight query
  colors it.
- `raku`: heredocs such as `q:to/END/`, whose body reads as code, delimiters
  of a quote that nest more than one level, a quote with a delimiter other
  than `/ | ! ' "` and the four pairs, a block in a string that holds a `}`,
  the forms of a regular expression in the body of `token`, `rule` and
  `regex`, which read as code, the numbers in a radix such as `:16<FF>`, the
  private method call `self!name`, and a Pod block in the abbreviated form,
  which ends at its first line.
- `vimscript`: the form of each command, so the pattern of `:s` and of `:g`
  and the right side of a mapping are items. A `"` after a command that
  takes a string as its last argument, as in `echo "a" " note"`, is a
  string. A comment after `"\ ` in a continued line. The member access
  `dict.key`, which reads as a concatenation. The heredoc of `let x =<<
  END`. Vim9 script: `#` comments, `var` and `def` with types.
- `fish`: the nesting of `if`, `while`, `for`, `switch`, `function` and
  `begin` blocks, so a keyword is found from the name of a command. The
  command after `else if` and after a second prefix, as in `and not test`,
  has no color of its own. The parts of an argument that touch, such as
  `$HOME/bin`, are separate nodes. The text in a brace expansion, such as
  `{a,b}`, is one word. In a string in double quotes, only `\"`, `\\`, `\$`
  and a newline are escapes, as in fish. The old redirection `^`.
- `nushell`: the form of each command, so a block, a closure, a list and a
  record are the same group. A subcommand, as in `str upcase`, is a plain
  word. The type of a parameter is found only right after its name, so a
  type such as `list<string>` reads as operators. A member with a space
  before it, as in `(ls) .name`, and a path that does not start with `./`,
  `../` or `~`. A word that starts with a digit, such as a date
  `2024-01-01`, reads as a number and a word. The operators with a name are
  words, so `and` is an operator also where it is an argument. Raw strings
  with more than two `#`.
- `awk`: the form of each rule and statement. A `/` after an operator such
  as `++` or `--`, as in `i++ / 2`, starts a regular expression, and a
  regular expression after `)` or `]`, as in `if (x) /re/`, is a division.
  The `@include` and `@namespace` directives of gawk, and its typed regular
  expressions such as `@/re/`.
- `tcl`: the text in braces reads as a script also when it is a list or a
  string, so the first word of a list in braces, as in `{a b c}`, is colored
  as a command. A `#` in braces is a comment where a command can start, also
  in a list. A parameter of `proc` with no braces, as in `proc f args
  {...}`, is not colored. The words `then`, `elseif` and `else` are keywords
  in any place of a command, and the words `on`, `trap` and `finally` of
  `try` are plain words. A word that starts with a digit, such as `2x`,
  reads as a number and a word.
- `glsl`: a directive is not read to the end of its line, so the items after
  `#version` or `#extension` are the items of the shader. The names of the
  types and the built-in functions are identifiers that the highlight query
  finds by their names, so a variable with the name of a type, such as
  `texture`, keeps the color of a type or a function. The names of a struct
  or a block are colored only after `struct` or before `{`. The macros of
  `#define` are not expanded.
- `verilog`: the keywords are the reserved words of IEEE 1800, so a reserved
  word of SystemVerilog, such as `logic` or `bit`, is a keyword in Verilog
  too. `begin` and `end` are keywords, not a group. A compiler directive is
  not read to the end of its line, and a macro with arguments, as in ``
  `MAX(a, b) ``, is a directive and a group. The attributes `(* ... *)` are
  a group with two operators `*`. The module of an instance is found only
  before `#`, before a call, or before a name and a group. The triple-quoted
  strings of IEEE 1800-2023 are not read.
- `vhdl`: `begin` and `end` are keywords, not a group. A qualified
  expression with a character in it, as in `t'('a')`, reads `'('` as a
  character. The external names of VHDL-2008, as in `<< signal .tb.x : bit
  >>`, are operators and names. The tool directives of VHDL-2019, as in ``
  `if ``, and the PSL statements in comments are not read.
- `thrift`: the form of each definition. A field name is found by the item
  after it (`=`, `,`, `;`, `}` or the id of the next field), so a field name
  before a comment and with no separator stays a variable. The type of a
  parameter is colored only when it is a base type or a name in the style of
  a type, such as `Work`. The language of `namespace` and the annotations of
  a type after the type, as in `string (a = "b")`, have no color of their
  own.
- `prisma`: the form of each block. A line break ends a field, so a block
  holds one node `line` for each line, and the first name of a line is the
  name of a field or of a setting. Each name in capitals, such as `USER`, is
  a constant, and each name in the style of a type is a type, wherever it
  is. The names of the functions, such as `now` and `cuid`, have no color of
  their own.
- `jinja`: line statements and line comments, such as `# for x in y`, a `{%
  raw %}` or `{% comment %}` block whose text holds `{%`, an expression that
  holds `}}`, such as a dict in a dict, and a text that ends with `{` at the
  end of the file. A statement is not matched with its end tag.
- `handlebars`: the raw blocks `{{{{raw}}}} ... {{{{/raw}}}}`, the tag
  `{{=<% %>=}}` of Mustache that changes the delimiters, a tag `{{ . }}`
  with spaces around the dot, the parameters `as |x|` of a tag that is not a
  block, and a text that ends with `{` at the end of the file. A block is
  not matched with its end tag.
- `liquid`: a `{% raw %}` or `{% comment %}` block whose text holds `{%`,
  the comments `#` in a `{% liquid %}` tag, the bodies of the tags `{%
  schema %}`, `{% javascript %}` and `{% stylesheet %}` of Shopify, which go
  to `htmllite` as text and not to JSON, JavaScript or CSS, and a text that
  ends with `{` at the end of the file. A tag is not matched with its end
  tag.
- `twig`: a `{% verbatim %}` block whose text holds `{%`, an expression that
  holds `}}`, such as a hash in a hash, the words `starts with`, `ends
  with`, `has some` and `has every` as one operator (`starts` and `ends` are
  keywords, and `has`, `some` and `every` are names), and a text that ends
  with `{` at the end of the file. A statement is not matched with its end
  tag.
- `sass`: the indent, so a line does not nest in the line above it, a
  comment `/*` over several indented lines with no `*/` (it ends at the end
  of its line), the old property syntax `:name value`, nested properties,
  interpolation inside a string, module variables such as `config.$x`, a
  list of values that goes on to the next line outside parentheses, and a
  declaration with no space after its colon, such as `color:red`, which
  reads as a selector with a pseudo-class. `@else if` reads as `@else` and
  the word `if`.
- `gherkin`: the keywords of the languages other than English, which `#
  language:` selects, the nesting of the scenarios in a feature and of the
  steps in a scenario, a line of text that starts with a tag, and a
  description line that starts with a step keyword, which reads as a step.
- `jsonnet`: the structure of each expression, a field name in brackets such
  as `[k]: v`, which is not marked, the parameters of a method of an object
  after the first one, and the format strings of `%`.
- `starlark`: the indentation of blocks, the format strings of `%` and
  `.format`, the names of the rules of Bazel beyond a short list of
  builtins, and the label syntax of Bazel in a string, such as
  `//pkg:target`.
- `rst`: the nesting of blocks by their indentation, so a line of a list
  item or of a directive body is a block of its own, and the content of a
  code block that is itself indented runs to the first line that does not
  start with a space. Also the rows of a grid table, which read as a line
  block, the cells of a simple table, option lists, definition lists,
  doctest blocks, the body of `raw` and `math`, a title with no underline
  under it that has an overline, which reads as a transition, and inline
  markup that spans lines.
- `elm`: the layout rule, the structure of each declaration, the shaders of
  `[glsl| ... |]`, effect modules, and the types after the first one in an
  annotation, such as `Html` in `Model -> Html Msg`, which read as
  constructors.
- `pug`: the indentation. A block of text gets its indentation from its first
  line, so a `script.` with no text takes the next indented lines. The same
  holds for a `//` and a filter with no text. The lines below a comment that
  has text on its own line read as Pug. The interpolations in a block of text
  and in a line of HTML have no colors. The part after the colon in
  `when 1: p` reads as JavaScript. A value of an attribute ends at a space
  that is not next to an operator. The code of `- if (a) {` is one line of
  JavaScript with an open brace.
- `haml`: the indentation, with the same rule for the text of a filter and of
  an empty `-#`. The lines below a comment that has text on its own line read
  as Haml. Ruby that goes on to the next line with `|` is not read. The
  interpolations in the text of a filter have no colors of their own. The
  filters `:erb`, `:plain`, `:escaped`, `:preserve` and `:cdata` have no
  colors in their text.
- `slim`: the indentation, with the same rule for the text of an engine and of
  an empty `|`, `'` or `/`. The lines below a `|`, a `'` or a `/` that has
  text on its own line read as Slim. The value of an attribute with no quotes
  ends at a space that is not in brackets. A word with an `=` after it, at the
  start of a text, is an attribute, as in Slim. Shortcuts that a program
  defines, such as `@role`, are not read. The interpolations in the text of an
  engine have no colors of their own. The engines `styl`, `textile`, `rdoc`,
  `creole`, `wiki`, `mediawiki`, `asciidoc` and `org` have no colors in their
  text.
- `blade`: the PHP in an attribute of a component, as in
  `:message="$message"`, which reads as a string of HTML. A directive that is
  not part of Blade is read only when a `(` comes right after it. Else it is
  text. An echo ends at the first `}}`, also in a string, and a directive in a
  `<script>` or a `<style>` is still a directive. The old form `{{{ $a }}}` is
  not read. A `<?php` with no `?>` is text.
- `astro`: the tags inside an expression, which the grammar `typescriptlite`
  reads as JSX, so an HTML tag with no end, such as `<br>`, can be an error
  there. A `{` or a `}` in a string or a comment of an expression counts as a
  brace. The `lang` and the `type` of a `<script>` are not read, so each
  script is TypeScript, JSON too. A `<style>` in a language other than `css`,
  `scss`, `sass` and `less` has no colors. The last line of a frontmatter that
  does not close is text when it has no newline.
- `mdx`: a brace in a string or in a comment of JavaScript, which counts as a
  brace, braces that nest more than five levels, a blank line in an import or
  an export outside braces, which ends it, the type arguments of a tag, such
  as `<Foo<string> />`, a JSX element as the value of an attribute with no
  braces, and the forms that `markdown` leaves out, such as the nesting of
  blocks by their indent. A start tag is not matched with its end tag. A line
  of prose that starts with `import` or `export` reads as JavaScript, as in
  MDX.
- `mustache`: the delimiters that `{{=<% %>=}}` sets, so the tags with these
  delimiters read as text, and the expressions of Handlebars, such as
  `key=value` and subexpressions. A section is not matched with its end tag.
- `smarty`: delimiters other than `{ }`, a full expression in a string in
  double quotes, such as `"{$x|upper}"` or a part in back quotes, where only
  the name of the variable has a color, a tag in a string that holds double
  quotes, `{literal}` with spaces in the tag, CSS or JavaScript with no space
  after `{`, which reads as a tag (as in Smarty), and a text that ends with
  `{` at the end of the file. A tag is not matched with its end tag.
- `razor`: an element in code that has no end tag and is not a void element of
  HTML, such as `<li>` alone, a statement such as `@if` in a quoted attribute
  value of an element in code, a comment between the parts of a statement,
  such as between `}` and `else`, code after `@if (x)` with no braces, `<` and
  a letter in a `<script>` of an element in code, a brace in a string of
  JavaScript in a `@section`, the expression in an interpolated string, which
  has one color, and the words of a query of LINQ, such as `from` and
  `select`, which read as names. The names of start tags and end tags are not
  compared.
- `stylus`: the indent, so a line does not nest in the line above it, an
  element whose name is also a property, such as `font`, which reads as a
  property, a custom element at the start of a line, which reads as a property
  or a name, an expression that starts with the name of an element, such as
  `a + b`, which reads as a selector, a pseudo-class that the grammar does not
  know after one colon, an interpolation that holds a string or a comparison,
  which reads as a block in braces, `+name` at the start of a line, which
  always reads as a mixin with a block, and the text of `@css`, which reads as
  Stylus.
- `wgsl`: the form of each declaration and statement. The angle brackets of a
  template, as in `array<f32, 4>`, are operators, so a call after them, as in
  `vec3<f32>(1.0)`, is a name, operators and a group. The checks of the
  compiler on numbers and names are left out. A directive of a preprocessor,
  such as `#import` of Bevy, is one token, and the items after it are items of
  the shader. Of the extension WESL, the grammar reads only the attributes. A
  block comment nests, but a block comment that does not close is an error.
- `hlsl`: the form of each declaration and statement. The angle brackets of a
  template are operators. An attribute in single brackets, such as `[unroll]`,
  is a group in brackets, and the highlight query knows it by its name. A
  semantic that a program defines has its color only in a `struct` or when it
  has a common name, such as `TEXCOORD0`. The words of a geometry or mesh
  shader, such as `triangle`, and the word `pass` are names that the highlight
  query finds by their place. The words that are keywords only in some places,
  such as `linear` and `sample`, are keywords in every place. The text of a
  root signature, the states of an effect and the ShaderLab language of Unity
  have no rules of their own. At the top of a text, a call after a name and a
  `;`, as in `x = y; f(z);`, reads as the name of a function.
- `metal`: the form of each declaration and statement. The angle brackets of a
  template are operators, so a function name after them, as in
  `add<float>(x)`, is a name. The type after `->` reads as a member. Raw
  strings and the prefixes of a string, as in `u8"a"`, are left out. The
  keywords of C++ that a shader does not use, such as `new`, `try` and
  `virtual`, are names. A parameter with a default value has no color of its
  own, and neither has a parameter of a method. At the top of a text, a call
  after a name and a `;` reads as the name of a function.
- `cuda`: the forms that `cpplite` leaves out. The arguments after a launch
  `f<<<grid, block>>>(x)` are a group in parentheses, not a part of a call,
  and the name of a kernel with template arguments, as in
  `f<int><<<1, 1>>>(x)`, is a name. Only the parameters of a function whose
  type is a basic type, such as `void`, have a color, and a parameter with a
  default value has none. The highlight query knows the types, functions and
  constants of the CUDA runtime by the form of their names, such as
  `cudaMalloc`. The qualifier `__launch_bounds__(256)` reads as a call.
- `webassembly`: the form of each field, instruction and script command, so a
  list and a folded instruction are the same node. The grammar does not check
  the names of the instructions, so each word with a dot, such as `foo.bar`,
  is an instruction. In a `br_table`, only the first label has the color of a
  label. The words that start a field, such as `ref` and `get`, are keywords
  in every place. An annotation can hold only the tokens of the text format,
  not a `,` or a brace. The text in `(module quote "...")` is a string. Of the
  component model, the grammar reads the lists and the common words. WIT is
  another language. A block comment nests, but one that does not close is an
  error.
- `bicep`: the line breaks, so the parts of an object or an array with no
  commas are in one element. A name or a string right before the colon of a
  conditional expression reads as a property when more than one item comes
  after the `?`, as in `a ? b + c : d`. The `?` of a conditional with no space
  before it, as in `a? b : c`, reads as the sign of a nullable type. A word
  such as `param` or `type` is a keyword only at the top of the file and only
  before a name. A string with three or more `$` before its quotes is not read
  as one string. A type after `|` or in brackets has the color of a type only
  when it is a basic type, such as `string`.
- `cue`: the comma that CUE adds at the end of a line, so a line break is
  white space. A string with two `#` around it is one token with no escape
  sequence or interpolation, a string in three quotes with two `#` around it
  reads as other items, and a string with three or more `#` is an error.
  `package` and `import` are keywords at the top level wherever a name or a
  path comes after them. The alias of a field, as in `X=name: 1`, is a name.
  The name before the `:` of a slice, as in `xs[a:b]`, reads as a field. The
  `-- file.cue --` lines of a txtar archive are not read.
- `kdl`: a nested comment `/* /* */ */`, which ends at the first `*/`, and a
  raw string with three or more `#`. The grammar reads KDL 1 and KDL 2 at
  once, so it accepts forms that are wrong in one of them, such as `true` and
  `#true`. A line break right after `/-` is an error. The nodes in the
  children of a node after `/-` keep their colors.
- `just`: the attribute `[script("python3")]` and the setting `shell` do not
  choose the language of a body, so a body with no `#!` line is always shell.
  A `#!` line with a language that the injection query does not know gives no
  injection. The indentation is not compared, so each line that starts with
  white space after a recipe is part of its body. The recipes of an inline
  `mod name::` are usual recipes. The constants, such as `RED` and `HEX`, are
  variables. The sigils `@`, `-` and `?` can come alone, or as `@-` and `-@`.
- `meson`: the line breaks and the match of `if` with `endif` and of `foreach`
  with `endforeach`. A placeholder such as `@0@` has a color in each string,
  not only in a format string or before `.format`. A string in one quote that
  goes over a line break with no backslash is an error. The names of the loop
  variables of `foreach` and of the assigned variables are usual variables.
- `puppet`: the form of each declaration and statement, and the interpolations
  in the body of a heredoc, which is one token. A heredoc ends at the first
  line that holds only `|` and a word, as in `| EOT`, or only a common
  delimiter, such as `EOT`, `EOF` or `END`. So a heredoc with another
  delimiter and no `|` does not end. The rest of the first line of a heredoc
  can hold one closing parenthesis and no brace of its own. A regular
  expression that starts with a space or `*` is not read. A bare word, such as
  `present`, has the color of a variable. The EPP templates.
- `rego`: the form of each rule, so the name of a rule is found from the item
  after it, and only at the top of the text. The words `if`, `contains`,
  `every` and `in` are keywords in every place but after a dot, also in a v0
  policy that uses them as names. The YAML of a `# METADATA` comment is a
  comment. A built-in function with a dot in its name, such as
  `json.unmarshal`, has the color of a method. An operator after a dotted rule
  name, as in `a.b := 1`, does not make the name a function.
- `nextflow`: the form of each declaration and statement, as for `groovy`. The
  name of a section with its colon, such as `output:`, is a section in every
  place, so the option `emit:` of an output is one too. A string in three
  quotes in a process with no operator before it reads as a script, also when
  it is the argument of `println`. A script is found in the body of a process
  and in one level of blocks in it. The `$x` and `${x}` in a script are left
  out of the shell text, so the text after one, as in `${x}.bam`, reads as a
  word of its own. A `#!` line gives a script to Python or R. A script in
  Perl, Julia, Ruby, Node.js or Groovy keeps the color of a string. The types
  and the records of the new syntax read as names and operators.
- `properties`: a placeholder such as `${a:b}` is one node with no parts, and
  it can hold placeholders of one more level only. The arguments of a message,
  as in `{0}`, are text. A line that ends with only a carriage return is not
  read. A `\u` with fewer than four digits reads as an escape of `u`.
- `ninja`: the indentation, so the variables of a rule, a build or a pool are
  lines after its first line, and a variable at the top has the same node. In
  the value of `command`, the references and `$$` have no node, because the
  grammar `shell` reads the text, and it reads `$$` as its own variable. A
  path with a space needs `$ `, as in Ninja.
- `ada`: the lines of the preprocessor `gnatprep`, such as `#if`, which are
  errors, and the obsolete forms with `!`, `%` and `:` in place of `|`, `"`
  and `#`. A call, an index and a type conversion have the same form, so each
  one is a call. In a type with a selected name, as in
  `X : Ada.Calendar.Time`, only the first name is a type. Only the first unit
  after `with` or `use` is a module, as in `with A, B;`. The name after `end`
  is a function, also when it ends a package.
- `cobol`: the columns of the fixed form. The text in columns 73 to 80 reads
  as items, a debug line with `D` in column 7 reads as a name and code, and a
  sequence number is read only when it has six digits and a space after it. A
  line that starts with zero to six spaces and `*` is a comment, also where
  the free form has a multiplication there. A comment at the start of a line
  holds the line break before it. A number with a decimal comma is two
  numbers. A reserved word that is not in the list of the grammar is a name.
  The commands of `EXEC CICS` and `EXEC DLI` read as items. A name alone
  before a period, after a comment or a sequence number, reads as the name of
  a paragraph.
- `abap`: ABAP CDS, the SQLScript in a method of AMDP and the native SQL in
  `EXEC SQL`, which read as ABAP items. ABAP reserves no word, so a name that
  is the same as a keyword reads as a keyword, except after a selector and
  before `=`. In a chain after a colon, as in `METHODS: a, b`, only the first
  name is a function. A comment with `*` is read only in the first column.
- `apex`: the angle brackets of a generic type, which are operators. The words
  of SOQL are keywords only in a query in brackets, not in a string of
  `Database.query`. In the arguments of an object of SOSL, as in
  `RETURNING Account(Id WHERE X = 1)`, the words of SOQL are names. A currency
  literal, as in `USD5000`, is a name, and `LAST_N_DAYS:30` is a name and a
  bind variable. `before` and `after` are keywords only before the event of a
  trigger. A type with a small first letter is a variable, unless it is a
  primitive type.
- `gdscript`: the indentation, so a block is a list of items like the others,
  and the words of Godot 3, such as `onready`, `export` and `tool`, which are
  names. A `%` with a space before it and none after it, as in `a %b`, reads
  as the unique name of a node. A placeholder in a string, such as `%s`, is a
  part of the string. A node path with a division after it and no space, as in
  `$A/b`, is one path. The type of a variable or a parameter is a type only
  when it starts with a capital letter or is a basic type.
- `haxe`: the branches of `#if` and `#else` are read one after the other, so a
  file whose branches each open a brace has a brace that does not close. The
  JavaScript in `js.Syntax.code("...")` and `untyped __js__("...")` is a
  string, and so is the markup in `jsx('...')`. A number that ends with a dot,
  as in `1.`, is a number and a member with no name. The angle brackets of
  type parameters are operators. A constructor of an enum with no arguments,
  as in `Red`, has the color of a type. The words `from`, `to` and `is` are
  keywords only when a name comes after them. Only the first three names of a
  module path are modules.
- `v`: the line breaks, so the name of a field of a struct has the color of a
  variable. Comments nest only to a depth of three. The items of an `asm`
  block and of a `sql` block read as V items. A name that starts with `$` in a
  string, as in older code, is a substitution. Names with characters outside
  ASCII are errors. The expression after `:` in a substitution is read only as
  a simple format, such as `:.2f`. In the older attributes, such as
  `[inline]`, the names are variables. Only the first two names of a module
  path are modules.
- `odin`: comments nest only to a depth of three. In a list of names with one
  type, as in `a, b: int`, only the last name is a parameter or a field. A
  field of a value of a struct is a property only when a comma is next to it,
  so the field in `Point{x = 1}` is a variable. The values of an enum with
  `=`, as in `East = 2`, are properties, and the values with no `=` are types.
  The body of an `asm` expression reads as strings. A number that ends with a
  dot, as in `1.`, is an error.
- `rescript`: the match between an opening tag and a closing tag of JSX. The
  white space tells a tag from an operator, so `a <b` reads as a tag. A slash
  with no space after it starts a regular expression when another slash comes
  later on the line, so `a/b/c` does not read as two divisions. Comments nest
  only to a depth of three. A type with a name that is not built in has the
  color of a type only after the name of a parameter in parentheses. The names
  of the built-in types, such as `string`, are types in every place. The
  regular expression in `%re("/x/")` is a string. The uncurried dot, as in
  `(. x) => x`, reads as a member.
- `purescript`: the layout, so a block is a list of items. A constructor after
  `->` in a type, as in `Int -> String`, has the color of a constructor. A
  typed hole, as in `?name`, is an operator and a name. The words `as`,
  `hiding` and `role` are keywords only at the top of the text and in the
  places where the language reads them. The word `via` and the roles, such as
  `nominal`, are names. An operator that ends with a backslash, as in `$\x`,
  takes the backslash.
- `asciidoc`: the nesting of blocks and of lists, and inline markup that nests
  or that spans lines. A title with a line under it, as in `Title` and
  `-----`, reads as text and a listing. A literal paragraph, which starts with
  a space, reads as a paragraph. The delimiter of a verbatim block has two
  forms, for four characters and for more, so a block of six dashes ends at
  five. An open block `--` after `[source]` is not a source block. The
  attributes of a block are one node, so only the language of a source block
  has its own color. A block such as `[plantuml]` or `[mermaid]` has no
  injection, and `:source-language:` is not read. The content of `[stem]`
  between `++++` goes to `htmllite`. Only the macros that the grammar lists by
  name are macros.
- `org`: the nesting of headlines, lists and drawers, and markup that nests or
  that spans lines. The states of a task are a fixed list, so the words of
  `#+TODO:` are not read. Subscripts, superscripts and the counter `[@5]` of a
  list are text. The code in `src_python{...}` is one node with no injection.
  A drawer with a name of its own reads as a property with no value. The
  arguments of a source block are one node. A term of a list needs a space on
  each side of `::`. An environment of LaTeX is read only at the start of a
  line.
- `typst`: the structure of an expression, because code is a flat list of
  items. A statement in markup such as `#let` goes on to the end of its line,
  so a value that continues on the next line with no open bracket reads as
  markup. Strong text and emphasis that hold code, math or brackets read as
  their parts, with no color of their own, and they cannot span lines. The
  arguments of a math function are items of math. The escapes in a string have
  no node. A raw block has a form for three and a form for four backticks. A
  raw block on one line whose text starts with `//`, as in
  ```` ```js // a``` ````, does not close. A `#` with a space or a mark after
  it can be an error. A block comment does not nest.
- `bibtex`: the names of people, the parts of a date and the lists of keys in
  a value, which are text. The grammar knows no type and no field by name, so
  a wrong name has the same color. The highlight query knows only `url`, `doi`
  and `eprint`. Math that holds more than one level of braces reads as a `$`
  and text. A `\"` in a value in quotes is a command, but BibTeX ends the
  value there.
- `plantuml`: the form of each kind of diagram, because a line is a list of
  items, and braces do not match. A keyword at the start of a line is a
  keyword in every diagram, so an enum value such as `end` has the color of a
  keyword. A member such as `file : File` has the color of a name. The type
  after a colon is a part of the message. The text of a message, of a label
  and of a note is one node, with no Creole markup and no HTML tags. An
  activity ends only at `;`, not at the SDL ends such as `|` and `>`. An
  activity on more than one line cannot hold a colon after its first one. A
  title such as `title: X` in a class reads as a message. The CSS between
  `<style>` tags reads as lines of a diagram. Salt, Gantt, EBNF and regex
  diagrams have few colors of their own.
- `standardml`: a comment that nests more than three deep, the line comment
  `(*)` of Successor ML, the quotations of HOL and SML/NJ, and Unicode symbols
  outside strings and comments, which are errors. The grammar tells a
  constructor from a variable only by its capital letter, so `nil` is known by
  its name, and a constructor in lower case is a variable. Of a type, the
  query finds the first name after `:`, `->` or `of`, the name after a type
  variable, and basic types such as `int`. So `list` in `int list` is a
  variable. `string` and `int` are types in every place. A name in lower case
  after `|` in a `case`, with an argument after it, reads as the next clause
  of a function.
- `fennel`: the form of each special form, so a parameter in a table or a
  list, as in `(fn [{: a}])`, has no color of its own. A special form is a
  keyword in every place, also as a name in a list of bindings. The names in a
  pattern of `match` or `case` are variables. A symbol that starts with a dot
  or a digit, such as `.x` or `2d`, reads as an operator or a number and a
  symbol. A string in the place of the documentation is a plain string. The
  code in a string of `lua` is not given to another grammar.
- `forth`: the form of a definition, so `:` and `;` are words that do not need
  each other. The number base, so `FF` after `hex` is a plain word. A word
  that a program defines to parse text or a name reads as a plain word, unless
  its name ends in `"`, and then the rest of the line up to a quote is a
  string. The text between `0 [if]` and `[then]` reads as code. A string ends
  at the end of its line. A `( ... )` comment ends at the first `)`. A list of
  locals is one node, with its comment part. The name after `:`, `'` or
  `postpone` cannot be a `\` or a `(` that starts a comment. The words of an
  assembler and of an object extension are plain words. The query finds only
  the common words of the standard.
- `smalltalk`: the form of each message and method, so the parts of one
  selector are separate nodes. A message with no argument has a color only
  after a class, a literal, a group, a pseudo variable or `;`, so `name` in
  `x name` is a variable. Local variables, as in `| a b |`, are names between
  two operators. The header of a method has its color only after `!` or `>>`,
  so a method of GNU Smalltalk in a class body, or a method alone in a code
  block, reads as messages. Only the first part of a selector in a header, and
  its parameter, have colors. A minus sign is an operator, also in `-5`. A
  name with `:=` right after it, as in `x:=1`, is one node. The text of a
  class comment in the chunk format reads as code, so one apostrophe there
  starts a string, and a `!!` outside strings and comments reads as two ends
  of a chunk. The pragma `<a: 1 b: 2>` has a color only when it has one part.
- `wolfram`: the precedence of the operators, and `[[` and `]]`, which read as
  two brackets each. A comment that nests more than three deep. The grammar
  takes a symbol that starts with a capital letter for a symbol of the system,
  so a function of a package, as in `RandomWalk[n]`, has the color of a
  function of the system. A control structure such as `If` is known only as a
  call in brackets. A name such as `\[Alpha]` is a node of its own, so
  `\[Alpha]x` is two nodes, and `\[Rule]` has the same color as a letter. A
  string template such as `` `1` `` is plain text. A file name after `<<` or
  `>>` with no quotes reads as items. A definition has the color of a function
  only when the operator comes right after its brackets, so `f[x][y] := 1`
  does not. The box language in a notebook reads as items.
- `lean`: comments nested deeper than three levels, and the syntax that a
  program adds with `syntax` or `notation`, which reads as names and
  operators. Lean does not reserve the names of tactics. So a tactic has a
  color only after `by`, `begin`, `<;>` or `·`, or when its name is in a list
  of clear names, such as `rw` or `omega`. Other tactics, such as `ring` on a
  line of its own, are names. A name that starts with a capital letter is a
  type, and a constructor has a color only in `| nil : List α`. In a type
  ascription such as `(f x : T)`, the names before the colon read as
  parameters. After `open A B`, only the first name is a module. In a module
  path of Lean 3, such as `data.nat.basic`, only the first part is a module.
- `rocq`: comments nested deeper than three levels, a string in a comment that
  holds `*)`, and a comment with no space after the dot of a sentence, as in
  `Qed.(* a *)`. A sentence with no dot goes on into the next one, so a
  command after it is a name. A tactic has a color at the start of a sentence,
  after `;`, and after `now`, `try`, `repeat`, `once` and `progress`, but not
  in brackets, as in `[auto | lia]`, or in braces after a goal selector, as in
  `2: { auto. }`. A term that starts a text with no command reads its first
  name as a tactic. Notations read as operators and names. A constructor has a
  color only after `|`.
- `agda`: comments nested deeper than three levels, nested holes, literate
  Agda, and the names in a `COMPILE` pragma, which is one node. Agda has no
  rule for the case of a name, so each name that starts with a capital letter
  is a type, and a constructor in a `data` block has the color of a function.
  In a signature of two names, as in `x y : A`, only the last name is a
  function. A colon with no space, as in `(x:A)`, is part of the name, as in
  Agda.
- `idris`: comments nested deeper than three levels, the interpolations and
  escape sequences of a raw string, as in `#"\#{x}"#`, a raw string with three
  or more `#`, literate Idris, and the code of a `%cg` directive, which reads
  as items. The names in a pattern and the arguments of a type, as in
  `Vect Z a`, are constructors. In `x, y : Double`, only the last name is a
  function. A field in a record declaration also reads as a function.
- `tla`: comments nested deeper than three levels, and the text before and
  after a module, which reads as items. PlusCal is read only from
  `--algorithm` or `--fair algorithm`, at the start of a comment or with no
  comment around it. An algorithm that comes after other text in a comment
  stays a comment, and a part of an algorithm with no such start reads its
  keywords as names. The configuration files of TLC (`.cfg`) are not read.
  After `VARIABLES` and `CONSTANTS`, the names have no color of their own. A
  definition in parentheses or brackets, as in `(LET a == 1 IN a)`, is a name.
- `applescript`: a nested comment `(* (* *) *)`, which ends at the first `*)`.
  The words of the dictionary of an application are names, and only the common
  commands, such as `activate`, have a color. A handler that starts with `to`,
  as in `to add(a, b)`, reads as a call, because `tell me to add(a, b)` has
  the same form. Only the first word of a handler name of more than one word,
  as in `on adding folder items to`, is a function. The labels of a handler,
  as in `on greet:name`, are names and colons. A line break is white space, so
  a name on the line after `on run` reads as a parameter, and a name on the
  line after `end` alone reads as the name of a handler.
- `autohotkey`: a command of version 1 with no comma, as in
  `MsgBox Hello, world`, reads as names and operators, and an apostrophe in
  its text starts a string. The text of a command of version 1 is a string,
  also when the command reads it as the name of a variable, as in
  `WinGetPos, X, Y`. A line of version 2 that starts with a name and a comma
  reads as a command of version 1. The code after a hotstring with the option
  `X` is a string. A continuation section is one string with no escape
  sequences and no variables, and it is read only when no `)` is on its first
  line. `contains` and `between` are names. A block in braces is not a node. A
  semicolon with no space before it starts a comment in an expression.
- `vbscript`: the tags `<%` and `%>` of ASP and the XML of a `.wsf` file. The
  names of the constants that do not start with `vb`, such as `ForReading`,
  are names, but not after `Const`. A name on the line after `Property Get`
  reads as the name of a property, because a line break is white space.
- `actionscript`: the XML literals of E4X, which read as operators and names.
  `include` is a name. The angle brackets of `Vector.<String>` are operators.
  A type that starts with a small letter, other than `int` and `uint`, is a
  name. A name in capitals is a type or a constant by its form only. A slash
  after an operator such as `++` starts a regular expression when a second
  slash is on the line, as in `i++ / 2 / 3`. A method with the name of a
  keyword, as in `map.delete(x)`, is a property and a group. Only the tags of
  a fixed list, such as `[Bindable]`, have the color of an attribute.
- `sas`: a macro call with no semicolon, as in `%setup` on a line of its own,
  whose statement goes on to the next semicolon, so a word such as `data`
  after it is a name. The words that start a statement are a fixed list.
  Another word, as in `scatter x=a`, is a keyword only when a name comes after
  it. The words of SQL in a statement, such as `like` and `between`, are
  names. In `proc sql`, the step ends at a macro statement such as `%if` or
  `%put`, and the SQL after it reads as items. An apostrophe or a semicolon in
  a comment in a statement of SQL can move the end of the statement. The code
  of `submit` and of `proc lua`, `proc python`, `proc iml` and `proc template`
  reads as SAS items. A format with no dot is a name. A name before a dot is a
  library, also when it is a table or a hash object.
- `hack`: a heredoc whose delimiter is not in the list of the grammar, as for
  `phplite`, whose body reads as items. A `<` with a space before it and a
  name right after it, as in `$a <b`, starts an element of XHP, and a `<<`
  before a name with no space starts an attribute, as in `1 <<FOO`. An element
  of XHP right after an item with no space reads as operators and names. A `#`
  right after an item, as in `f();#text`, starts the label of an enum class
  and not a comment. A call with type arguments, as in `f<int>($x)`, is a name
  and operators, so the name has no color of a function. A variadic parameter,
  as in `string ...$rest`, is a variable. The escape sequences in `re"..."`
  have no node.
- `vala`: the angle brackets of a generic type, which read as operators. A
  regular expression is read only after an operator or at the start of a part
  of a group, so after `return` it reads as divisions. A division right after
  `++` or `--`, as in `a++ / b / c`, can read as a regular expression. The
  parameters of a delegate or a method with type parameters, as in
  `bool Filter<T> (T item)`, are names. A constructor with a name, as in
  `Foo.from_file (...)`, is the call of a method. `var`, `get`, `set` and the
  other contextual words are keywords in every place, except after a dot. A
  call after a semicolon and a name, as in `return x; f ()`, has the color of
  a declaration. The escape sequences in a character and in a regular
  expression have no node.
- `luau`: a long bracket of a level above 4, as for `lua`. The type
  parameters, as in `<T, U...>`, are names and operators. Only the first type
  of a list of types with no colon has the color of a type, and only when it
  is a basic type. The parameters of a function with type parameters have a
  color only when they have a type. A method call with no parentheses, as in
  `obj:m "x"`, is a call of a function. A field after `;` in a table, as in
  `{ 1; a = 1 }`, is a name. `continue` is a keyword in every place, and
  `type` and `export` are keywords only at the top of the text. `1..2` reads
  as two numbers.
- `mojo`: the indentation, so a block is a list of items like the others. The
  words `mut`, `out`, `ref`, `read` and `deinit` are keywords only before
  another name at the start of an argument, and `ref` also in a statement.
  `owned`, `inout` and `borrowed` are keywords in every place. Only the first
  three names of a module path after `from`, and the first name after
  `import`, are modules. A keyword that a call names, as in `f(var=1)`, is a
  keyword. A type is a name with a capital letter, so a constant of one
  letter, as in `N`, has the color of a type. A format after `:` in a t-string
  reads as items. The code of MLIR in back quotes is one name.
- `hare`: a name with a module is a node `module` for its prefix and an item
  after it. A type is found only from its place, such as after `:`, `as`,
  `is`, `[]` or before `{`, so a type in the arguments of `size(point)` or a
  type embedded in a struct is a name. The two names of a bitwise or in a
  group, as in `(a | b)`, have the color of types, as in a tagged union. The
  type `size` is found only before an operator, `{`, `;` or the end of a part
  of a group. The names in `use strconv::{itos}` are names. A field after
  `@offset(8)` is a name. The escape sequences in a rune have no node. `{}` in
  every string is a field of a format.
- `opencl`: the form of each declaration and statement. The angle brackets of
  a template are operators. A directive is not read to the end of its line, so
  `#x` in a macro body reads as a directive. Raw strings, string prefixes and
  the word operators of C++, such as `and`, are left out. The keywords of C++
  for OpenCL, such as `class` and `new`, are keywords in OpenCL C too. Only
  the parameters of a function at the top of the text have a color, and a
  parameter with a default value or an array size has none. The highlight
  query knows the vector types and many built-in functions by the form of
  their names, so a function of the program such as `native_x` has the color
  of a built-in function.
- `llvm`: the form of each instruction and the end of a line. The grammar does
  not list the attributes, so each word that it does not know has the color of
  an attribute. The names of the instructions, the keywords and the calling
  conventions are fixed lists, so a new one reads as an attribute. A word such
  as `max` or `fast` is a keyword in every place. A word and a colon are a
  field in parentheses and a label in every other place, so `module:` after
  `^0 =` is a label. MIR and TableGen are left out.
- `gas`: the instruction set of each machine. The grammar does not know the
  processor, so it finds a comment by its sign and the characters after it.
  `#` or `@` with no space after an operand, as in `%eax #copy`, is not a
  comment. `;` after a statement is a separator, so a comment there that
  starts with a word in lower case, as in `nop ; save it`, reads as an
  instruction. The comment signs `!`, `|` and `*` of other processors are left
  out. A register with no `%` has its color by its name, so a symbol named
  `a0` or `s1` has the color of a register. The lines of a `#define` after `\`
  are operands until the next `;`. A parameter of a macro in a name, as in
  `.L\name\()_x`, has no color of its own. A space around `##` starts a
  comment.
- `linkerscript`: the form of each command. A name outside an expression can
  hold wildcards and signs, so `a*b` in the arguments of a macro is one name.
  An expression goes on to a `;`, a comma, a brace or the end of its group, so
  with no `;` the names after it are part of the expression. A section name
  with `-` in the argument of a function, as in `SIZEOF(.note.gnu.build-id)`,
  reads as names and operators. The memory region after `>` has no color of
  its own after a fill such as `=0x90`. `global`, `local` and `extern` of a
  version script are names that the highlight query finds by their place. The
  scripts of MRI and quoted names with an escape are left out.
- `openscad`: the form of each statement. The signs `!`, `%` and `*` before a
  part have the color of a modifier only at the start of the text, after a
  `;`, a block or an include, or at the start of a block. In other places,
  such as after `translate(...)`, they are operators. The annotations of the
  customizer, such as `// [1:10]`, are comments. The highlight query knows the
  built-in modules and functions by their names, and the names of a library
  such as BOSL2 are calls.
- `freemarker`: a comment inside a tag or an expression, a `>` or `>=` as an
  operator in a tag in angle brackets outside a group (the first `>` ends the
  tag, as in FreeMarker), and the choice between the two forms of tags, so
  `[#fff]` or `[@x]` in the text of a template with angle brackets reads as a
  tag. The name of a variable in `<#assign x = 1>` has the color of an
  attribute. In `<@form.input />`, only `form` has the color of a function.
  The text of the old block `<#comment>` has colors. A tag is not matched with
  its end tag.
- `velocity`: directives in a string, such as `"#if($x)a#end"`, where only the
  references have a color, names with a `-`, a space between the name of a
  macro and its `(`, which makes the call text, a directive that a program
  defines and that has no `(`, and a `(` right after `$name`, which is text,
  as in Velocity. An expression of JavaScript in `${ }` reads as a reference.
  A `##` in the text always starts a comment. A directive is not matched with
  its `#end`.
- `jsp`: the XML form of the tags, such as `<jsp:scriptlet>` and
  `<jsp:directive.page>`, whose content reads as HTML and not as Java, and an
  expression in the value of an attribute of a directive, which has the color
  of a string. A `%>` in a string of Java ends the tag, as in JSP. A template
  string of JavaScript with `${ }` reads as an expression of the Expression
  Language. In `${a ? b:c}` with no spaces, `b:c` reads as two names. An
  action such as `<c:if>` is a tag of HTML, and it is not matched with its end
  tag.
- `heex`: the difference between EEx and HEEx, so a `{` in the text of a plain
  EEx template starts an expression, and the attribute
  `phx-no-curly-interpolation`, which does not stop that. A brace in a
  character such as `?{`, in a comment or in a sigil with no quotes counts as
  a brace. A tag of EEx in a comment of HTML has no color of its own. A `%>`
  in a string of Elixir ends the tag. The `type` of a `<script>` is not read,
  so each script is JavaScript. A `<` before a letter in a template that is
  not HTML starts a tag. A start tag is not matched with its end tag.
- `gotemplate`: delimiters other than `{{ }}`, the form of each action, the
  verbs of a format string of `printf`, and the language of the text, which is
  HTML or YAML by the injection query. Each name with no dot and no `$` has
  the color of a function, and only the functions of Go itself are builtins,
  not those of Helm or Sprig. The number in `$x -1` reads as one number. An
  action is not matched with its `{{ end }}`.
- `wikitext`: the nesting of templates and tables, because their marks are
  parts of a line. A `|` and a name with `=` read the same in a template, a
  table and a link. So a cell such as `| a = b` has a parameter name, and an
  attribute after `|` is a parameter name too. A link, bold text and italic
  text end at the end of their line. An attribute without quotes after `|`, as
  in `| width=3 | x`, has no color for its value. A tag that spans lines is
  not read. The content of `<timeline>`, `<score>` and `<gallery>` reads as
  Wikitext. Only the parser functions that the grammar lists by name, and
  those with a `#`, are functions. The term and the definition of
  `; term : text` are text.
- `roff`: the tables of tbl, the formulas of eqn and the pictures of pic,
  which read as lines of text. The macros of man and of mdoc are read in every
  page. A font lasts to the end of the line at most, so the text on the line
  after `\fB` or after `.B` with no argument has no font. The end macro of
  `.ig xx` and of `.de xx yy` is not read, so an ignored block ends only at
  `..`. A change of the control character or of the escape character, as in
  `.cc` and `.ec`, is not read. An escape with a delimiter other than `'` has
  a color only for its first letter. The text of `.Nd` reads as a string.
- `textile`: the nesting of lists, and inline markup that nests or that spans
  lines. The marker of a block is one node with its attributes, and only the
  class of `bc(ruby).` is a node of its own. The padding, as in `p((.`, is not
  read, so such a line is text. Markup in brackets, as in `[*a*]b`, has no
  rule of its own. The language in a class must come first, as in
  `bc(ruby numbers).`. A definition between `:=` and `=:` that spans lines is
  text. A code block whose class does not close at the end of the text is an
  error.
- `po`: the grouping of lines into an entry. A previous message `#|` and an
  entry out of use `#~` are comments with no parts. The flags do not choose
  the format, so a placeholder of C, Python, Qt, Ruby or a brace format has a
  color in every message. A field of the header has a color in every string
  that is on a line of its own. The expression of `Plural-Forms` is a string.
- `pod`: the nesting of lists, and the lines of a paragraph as one node. A
  line that starts with a space is verbatim, also in a paragraph. A verbatim
  block has no injection, because nothing names its language. A formatting
  code has three forms, for one, two and three angle brackets. A link with a
  `|` in its target ends at that `|`. Text before the first command is Pod,
  not Perl. The content of a block whose format starts with a colon, as in
  `=begin :html`, reads as Pod.
- `jq`: the structure of an expression, because a program is a flat list of
  items. A shell command around a program, as in `jq '.a' file`, is an error,
  because a single quote is not a part of jq. A name with no `$` always has
  the color of a function, so a parameter of a function has its own color only
  in the definition. The functions of jq are a fixed list in the highlight
  query, so a function that a program defines with the same name has the color
  of a built-in one after its definition. The name of an object key in a
  pattern after `as` has the color of a property. A call with a space before
  the parenthesis, as in `map (.a)`, is a name and a group. A wrong escape
  sequence in a string has the color of a correct one.
- `apacheconf`: the match between the start and the end of a section, because
  a file is a flat list of lines. The grammar does not know the names of the
  directives, so a wrong name has the same color. Only the directives and the
  sections whose names it lists take a regular expression, so the pattern of
  `Header edit` is text. An expression in quotes, as in
  `<If "%{HTTP_HOST} == 'a'">`, is a string with variables, and its operators
  have no color. The format codes of `LogFormat` with no braces, such as `%h`,
  are a part of the string. The flags of a rule in quotes, as in `"[L]"`, are
  a string. A `!` inside a pattern in quotes is a part of the regular
  expression. The Perl code of a `<Perl>` section reads as directives. A `#`
  after a directive is text, as in httpd.
- `antlr`: the groups of a rule, because a rule is a flat list of items. An
  action has an injection only when `options` names the target language. A
  reference such as `$expr.text` in an action has no color of its own, because
  the target language reads it. An action that holds a brace in a comment that
  starts with `#` can end at the wrong brace. A `//` in an action starts a
  comment, so a division `//` of Python hides a brace on the same line. A
  template of ANTLR 3 between `<<` and `>>` reads as items. A `scope` of ANTLR
  3 is a name, and after a global `scope A { ... }` with no semicolon the next
  rule name has the color of a reference. A bracket after the name of a token
  at the start of a statement opens arguments, not a set of characters. In an
  `import` with more than one name, only the first is a module.
- `ebnf`: the two notations are one grammar, so a form that is wrong in one of
  them has no error. A name of ISO 14977 with spaces, as in
  `white space = ...`, reads as many names, and only the last one has the
  color of a definition. A set of characters with only letters, as in `[eE]`,
  reads as an option with a name. An option with one-letter names and a dash
  and no space, as in `[a-b]`, reads as a set. A special sequence needs a
  space after its first question mark and before its last one, so `?a?` is a
  name between operators. A comment does not nest. The escape sequences in a
  literal have no node, because ISO and W3C have none. A `\"` in the middle of
  a literal, as in `"a\"b"`, ends the literal. The alternative brackets
  `(/ /)` and `(: :)` read as brackets and operators.
- `capnp`: the form of each declaration, because a file is a flat list of
  items. A name is a type when its last part starts with a capital letter, as
  the compiler asks, so a wrong name has the color of its form. A name with
  dots is one node, so the scope and the type have one color. An enum value in
  an expression, as in `= meter`, is a variable. A value of an enum with an
  annotation between the name of the enum and its brace, as in
  `enum E $x("y") {`, can have the color of a property or of a method. The
  targets of an annotation that are not keywords, such as `field`, are
  variables. The number and the ID after `@` have one color.

### Decide what to do with a disabled pattern that starts with a wildcard

`ts_query_disable_pattern` of upstream removes a pattern from the pattern map.
It does not change `wildcard_root_pattern_count`, which counts the patterns
that start with `_`. After that, C reads outside the map when the map is too
short. `disablePattern` in `query.go` ports the fault, and Go panics with
`index out of range`. When the map is long enough, the search for a pattern
starts at the wrong place, so the query can lose matches. The package `inject`
disables patterns, so an injection query with `injection.combined` and a
pattern that starts with `_` finds the fault. No query of transit has such a
pattern. A query of a user can have one. A fix is a deliberate difference
from upstream, so the maintainers decide on it, and on a report to upstream.

## The command transit

### Build a universal binary for macOS

`kenshaw/iv` packs a universal binary for macOS with `lipo`, on a runner of
macOS. The release of the command builds amd64 and arm64 for macOS on one
runner of Linux, and it packs no universal binary. From D149.

### Correct the package names of three entries of grammars.json

The entries of `cypher`, `surrealql` and `yql` that xo writes give the name of
the grammar in `package`. The Go packages are `neo4j`, `surrealdb` and `ydb`
(D107). The golden harness makes the field from the name of the grammar. Make
it from the folder for a grammar that xo writes, and write the record again.
Then `TestEveryGrammarFolderHasAnEntry` can compare the field for these
grammars too.
