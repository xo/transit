# D164. The rest of the PostgreSQL grammars

Status: Decided, amends D122.

The maintainer asked on 2026-12-19 to finish the backlog items of the grammars
`postgres` and `plpgsql`. The maintainer also decided that day that the
grammar `postgres` takes an expression alone as its whole input, so that the
condition of `IF` in a body of PL/pgSQL gets no `ERROR` node, and that usql
pays for it.

## The grammar postgres

On 2026-12-19, the grammar went from 10,340 parse states, 163 of them large,
and a `parser.go` of 842,044 bytes, to 11,590 parse states, 259 of them
large, and 936,700 bytes. These are the costs of the forms:

| Form | Parse states | Large states |
| --- | --- | --- |
| An expression alone as the whole input | -279 | +177 |
| A typed literal with a modifier, as `interval(2) '1 day'` | +46 | +12 |
| An operator token as the value of an option | 0 | 0 |
| `ANY`, `SOME` and `ALL` after an arithmetic operator | +27 | -60 |
| A cast after `IN` in `position` | +39 | 0 |
| `FORMAT JSON`, and `RETURNING` after the query of `json_array` | +904 | -40 |
| `JSON_TABLE` and `XMLTABLE` in `FROM` | +59 | -7 |
| A type as the value of an option | +7 | 0 |
| The statements in `CREATE SCHEMA` | +37 | +5 |
| A column named `exclude` or `period` | +9 | 0 |
| A body in SQL before the options of `CREATE FUNCTION` | +401 | +6 |
| Any statement in `BEGIN ATOMIC` | 0 | +3 |

The expression alone costs more large states than the 90 that the backlog
gave. The states after an expression merge into fewer and larger states.
The later forms bring the count of large states down from that peak.

These forms make the tables smaller:

1. `ANY` and `SOME` are one token, which the tree shows as the node
   `keyword`, and they leave the reserved words.
2. `FORMAT JSON`, `KEEP` and `OMIT`, and `EMPTY` and `ERROR` are one token
   each, shown as `keyword`.
3. `COLUMNS` is a clause of a function call, not a rule of its own.
4. In `CREATE SCHEMA`, a view or an index comes only last.

These forms stay out, and `docs/BACKLOG.md` lists them:

1. `DEFAULT` without `ON EMPTY` or `ON ERROR` in a column of `XMLTABLE`,
   which costs 35 large states.
2. A `PATH` that is not a string in a column of `XMLTABLE`, which costs 15
   large states.
3. A view or an index in `CREATE SCHEMA` with another statement after it,
   which costs 64 large states.

`ALIGNMENT = double` is now the keyword `DOUBLE`, where it was a name.

## The grammar plpgsql

The count of `FETCH` and `MOVE` is the node `sql_expression`, which the
injection query gives to the grammar `postgres`. The external token
`_sql_count` ends at `FROM` or `IN` outside parentheses and `CASE`, as
PostgreSQL reads it. A name with no `FROM` or `IN` after it stays the
cursor, also after `FORWARD` and `BACKWARD`. On 2026-12-19, the grammar has
1,058 parse states, and its `parser.go` is 100,909 bytes.
