# D155. xo writes small grammars for five languages of usql

Status: Decided, amends D21, D23, D106, D107, D113, D124 and D125.

usql imports 15 grammar packages of transit, and on 2026-12-11 they made
half of the binary of usql. Five of the packages are large for what usql does
with them, which is to highlight the syntax of a statement:

| Package | Grammar | From | `parser.go` |
| --- | --- | --- | --- |
| `grammars/surrealdb` | `surrealql` | `surrealdb/surrealql-tree-sitter` | 6.3 MB |
| `grammars/neo4j` | `cypher` | `taekwombo/tree-sitter-cypher` | 14.4 MB |
| `grammars/ydb` | `yql` | `udovin/tree-sitter-yql` | 5.1 MB |
| `grammars/cql` | `cql` | `shotover/tree-sitter-cql` | 0.4 MB |
| `grammars/oracle` | `oracle` | xo (D124, D125) | 7.1 MB |

The maintainer decided on 2026-12-11:

1. These five grammars are the scope. The other grammars that xo wrote for
   usql (`postgres`, `plpgsql`, `mysql`, `sqlserver`, `sqlite3`, `duckdb`,
   `clickhouse`, `trino`, `sql` and `usql`) stay as they are.
2. xo writes a small grammar for each of the five languages, and it replaces
   the grammar of its package in place, as D143 did for the generic `sql`
   grammar. The module, the package path, the package name and the functions
   `Language`, `Queries`, `NodeTypes` and `Keywords` stay the same, so usql
   needs no change to its imports. xo writes each grammar from the official
   documentation of the language. The grammars of
   `surrealdb/surrealql-tree-sitter`, `taekwombo/tree-sitter-cypher`,
   `udovin/tree-sitter-yql` and `shotover/tree-sitter-cql` stop being
   copied. The Oracle grammar was already a grammar of xo, and it gets a
   smaller and more lenient grammar.
3. The aim is a grammar that is small and that highlights well: the tokens,
   the keywords, the literals, the comments, the strings and the common forms
   of the statements. The grammar does not need every rule of the language.
   D143 and `grammars/sql` are the model of a lenient grammar.
4. The maintainer gave no size target. D147 does not apply to these
   grammars, because they are SQL grammars or grammars of the languages of
   database systems. The work measures the size of each grammar and reports
   it.

The work follows from these choices:

1. The grammars of the four other repositories stay in the golden set, but
   they get no Go package, as D143 point 6 says for
   `DerekStride/tree-sitter-sql`. Each of the five modules has a
   `tree-sitter.json` that names `xo/transit`, so its package takes the entry
   of xo in `grammars/grammars.json`.
2. Each grammar keeps its name, which `Language.Name` gives: `surrealql`,
   `cypher`, `yql`, `cql` and `oracle`. usql registers each language under
   this name, and the injection queries name the languages by it.
3. The node names, the constants of the symbols and the fields, and the
   queries of the five packages change. On 2026-12-11 the usql peer said
   that usql uses none of them. Its highlight tests use the captures that the
   queries give, and the new queries give them too.
4. The license of each module is the license of transit, as for each grammar
   that xo writes. The license files of the other repositories leave the
   modules.
5. The Oracle grammar keeps its injection query of D153.

## Measurements

A small grammar reads no statement word by word. A statement is a list of
items up to a `;`: keywords, names, literals, operators, function calls
and groups in parentheses, brackets or braces. `docs/GRAMMAR.md` gives the
rules that keep the tables small. No grammar has an external scanner, so
the old scanners of `surrealql` and `oracle` leave the modules.

These are the sizes on 2026-12-11. The cost to a binary is the size of a
program that parses with the package, built with `-trimpath -ldflags='-s
-w'`, less the size of the same program without the package. Each cost
holds about 230 KB of the runtime, which all grammar packages share.

| Package | `parser.go` before | `parser.go` after | Parse states after | Binary before | Binary after |
| --- | --- | --- | --- | --- | --- |
| `grammars/surrealdb` | 6,317,771 bytes | 133,184 bytes | 57 | 5,185,536 bytes | 299,008 bytes |
| `grammars/neo4j` | 14,444,419 bytes | 94,620 bytes | 51 | 4,816,896 bytes | 282,624 bytes |
| `grammars/ydb` | 5,087,314 bytes | 191,733 bytes | 101 | 3,178,496 bytes | 323,584 bytes |
| `grammars/cql` | 424,728 bytes | 142,782 bytes | 52 | 389,120 bytes | 299,008 bytes |
| `grammars/oracle` | 7,115,209 bytes | 180,902 bytes | 51 | 3,289,088 bytes | 311,296 bytes |

The five packages together added 15,867,904 bytes to a binary before, and
they add 528,384 bytes now.

The sizes after come from the Go backend before D154. With the compressed
tables of D154, each `parser.go` is 35,999 to 67,460 bytes: 50,231 for
`surrealdb`, 35,999 for `neo4j`, 67,252 for `ydb`, 47,705 for `cql` and
67,460 for `oracle`.

The grammars read the inputs of the old corpora of their packages. Only
one input of the 593 of `surrealql` has an error, because the small
grammar leaves out the regular expressions of SurrealQL, such as `/a.b/`.
