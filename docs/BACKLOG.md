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

### Keep the tables of NEOVIM.md current

The tables of [`NEOVIM.md`](NEOVIM.md) come from one scan of the query files
of the set on 2026-09-30. Add a check to the golden harness that scans the
query files of each grammar in the cache, and that fails when a table of
`NEOVIM.md` or a mark [N] of `CANDIDATES.md` differs from the scan. Until the
check exists, step 8 of "Steps to add a grammar to the set" in
[`GRAMMAR.md`](GRAMMAR.md) keeps them current by hand.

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
of the first batch of tier 4 (D167). The rest of tier 4 is not done.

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
common in the documents of a project (D167). Add another language when a
consumer asks for it.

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

## The command transit

### Build a universal binary for macOS

`kenshaw/iv` packs a universal binary for macOS with `lipo`, on a runner of
macOS. The release of the command builds amd64 and arm64 for macOS on one
runner of Linux, and it packs no universal binary. From D149.

## The setup of the repository

These items come in phase 1 and later, as the plan says.

### Add the tests of the port rules

[`UPSTREAM.md`](UPSTREAM.md) and [`GRAMMAR.md`](GRAMMAR.md) name tests that
hold their rules:

1. Each folder in `grammars/` has an entry in `grammars/grammars.json`, and
   each entry has a folder.
2. Each ported function has a doc comment that names its C function or its
   Rust function.
3. From phase 6 on, the ledger has one line for each commit from the base
   commit to `upstream.txt`, in order, with no gap and no line twice, as
   "The ledger" in `UPSTREAM.md` says.
