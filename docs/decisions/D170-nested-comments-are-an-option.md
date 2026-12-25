# D170. A block comment that nests is an option of the usql grammar

Status: Decided, amends D105 and D108.

D105 item 5 says that a block comment of the usql grammar does not nest. So
usql split the statement `select 4 /* a /* n */ ; */;` at the `;` in the
comment, and PostgreSQL and DuckDB reported an error. In
`/* a /* n */ b */ select 1;`, usql sent the statement `b */ select 1;`. The
usql peer raised this on 2026-12-25. In SQLite a block comment does not nest,
and `select 1 /* a /* n */ + 1;` is a valid statement. So one rule does not
fit every dialect.

The maintainer decided on 2026-12-25:

1. `usql.Options` has a new field, `NestedComments`. With it on, a `/*` in a
   block comment opens another comment, which its own `*/` closes. A comment
   that does not end runs to the end of the input.
2. With it off, a block comment ends at the first `*/`, as before. It changes
   nothing when `BlockComments` is off.
3. It is off in the default options, so `Language` and the default corpus do
   not change.
4. The sample programs set it for `postgres`, `duckdb`, `sqlserver` and
   `clickhouse`. The scanners of the grammars of these dialects already nest,
   and the scanners of the other SQL grammars do not.
   The usql peer ran both forms on servers on 2026-12-25. PostgreSQL 18, SQL
   Server 2022, ClickHouse 26.11 and DuckDB nest. MySQL 26.7, MariaDB 13.1,
   Oracle 26ai and SQLite do not. Nobody tested Trino or CQL.
5. It is not a flag of dbmeta yet. When dbmeta has a flag for it, dbmeta holds
   the answer for each dialect, as it does for `BackslashEscapes` (D142).
