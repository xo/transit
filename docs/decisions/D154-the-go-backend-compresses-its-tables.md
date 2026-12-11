# D154. The Go backend compresses its tables

Status: Decided, amends D121.

The usql peer asked on 2026-12-11 for smaller grammar tables. The 15 grammar
packages that usql imports add 23.3 MB to a stripped usql binary, and a usql
binary with no drivers is 46 MB. The tables are most of those bytes. The Go
literals of the tables are in `.noptrdata`, which is writable data, and only
the dense parse table is a string in `.rodata`. The maintainer chose on
2026-12-11 to measure the forms first, and question 118 gave the
measurements below. The maintainer then decided on 2026-12-11 to compress
the tables of every grammar.

## The decision

1. The Go backend writes the tables of every grammar package as one string
   constant, `tables`, compressed with `compress/flate` of the standard
   library. `abi.Pack` writes the string. It holds the dense parse table,
   the small parse table and its map, the parse actions, the field maps,
   the alias tables, the lex modes, the primary state IDs, the reserved
   words, the supertype tables, the tables of the external scanner and the
   two lex tables.
2. The names and the metadata of the symbols and the fields stay Go
   literals, because the constants of the symbols and the fields index them.
3. `Language` unpacks the string once with `abi.Language.Unpack`, in the
   `sync.OnceValue` that it already has. The runtime then reads the tables
   as it did before.
4. The API of a grammar package does not change.
5. This amends condition 3 of D121. A language that a program uses holds its
   tables on the heap once. The compressed string stays in `.rodata`, so the
   program holds no second copy that it can use.
6. The item of `BACKLOG.md` that measured the small parse table as a string
   is deleted, because the small parse table is no longer a literal.

Conditions 1, 2 and 4 of D121 still hold. The binary is smaller. The parse
reads slices on the heap, which is the form of D74 that D121 measured at the
same speed as the string. The root module still imports only the standard
library.

## The measurements

The measurements ran on 2026-12-11 at commit 6785276, with Go 1.27.4 on
linux/amd64. The table bytes are the bytes in memory of each table that
`abi.TablesOf` gives. The lex tables are counted from `parser.go`, because
`TablesOf` does not give them. A range of a lex table is 12 bytes, and a
state is 16 bytes.

### The compressed form

| Set of grammars | Tables before | Compressed |
| --- | --- | --- |
| The 15 grammars of usql, without the lex ranges | 18.74 MB | 1.75 MB |
| The lex ranges of the 15 grammars of usql | 4.88 MB | 0.17 MB |
| All 34 languages, without the lex tables | 33.27 MB | 2.79 MB |

The compression level is 9. Before the decision, a test unpacked the tables
of the largest grammars with `compress/flate` alone, and the table below
gives the time. The heap holds the unpacked bytes of each language that the
program uses. "The result" below gives the time of `Language` itself.

| Grammar | Heap | Unpack |
| --- | --- | --- |
| surrealql | 4.81 MB | 2.65 ms |
| oracle | 2.80 MB | 2.68 ms |
| yql | 2.85 MB | 1.82 ms |
| postgres | 1.63 MB | 1.79 ms |
| sqlserver | 1.08 MB | 1.39 ms |

The lex ranges of neo4j are 4.30 MB of the 4.88 MB. They compress well,
because each of its 873 lex states holds the same ranges of Unicode for an
identifier.

### The forms that read the tables in place

These forms keep condition 3 of D121.

1. A higher threshold for a large state. Upstream writes a state with more
   than 64 entries as a row of the dense table. Seven grammars were
   generated again with a threshold of 128, and their tables went from
   19.30 MB to 11.76 MB. An estimate for all 34 languages makes the dense
   tables 7.68 MB, down from 18.06 MB. A parse of 10 KB was slower by up to
   17 percent, and a parse after one key by up to 31 percent, on oracle.
   This form breaks condition 2 of D121.
2. A comb vector. It makes the dense tables of all 34 languages 19.86 MB,
   which is larger. D121 measured the same result for three grammars.
3. A parse action in 8 bytes. `abi.ParseActionEntry` is 16 bytes, and
   `TSParseActionEntry` of C is 8 bytes. This saves 2.15 MB for all 34
   languages and 1.32 MB for the grammars of usql. It is not measured for
   speed.
4. A large character set that the lex states share, as the C backend does
   with `set_contains`. This saves up to 4.2 MB for neo4j and 1.7 MB for
   cpp. It needs a new field in `abi.LexState`, and it is not measured. A
   state that shares a whole run of ranges with another state saves only
   0.66 MB for neo4j, because the targets of the ranges are not the same.
5. The literals as strings. This moves the tables to `.rodata` but does not
   make them smaller. D121 measured a slower search of a small state on a
   string.

Forms 3 and 4 together save about 5.5 MB for the grammars of usql, so their
tables stay at about 18 MB. The compressed form makes them about 2 MB.

### The speed of a parse

The benchmark parsed a sample of `samples/` repeated to 10 KB, with the Go
runtime. It gives the median of 6 runs of the tables before the decision
and of the tables with a threshold of 128.

| Grammar | Parse, now | Parse, 128 | Parse after one key, now | Parse after one key, 128 |
| --- | --- | --- | --- | --- |
| surrealql | 573 µs | 673 µs | 3.70 µs | 3.68 µs |
| oracle | 383 µs | 414 µs | 8.10 µs | 10.60 µs |
| yql | 672 µs | 733 µs | 1,624 µs | 1,742 µs |
| clickhouse | 595 µs | 603 µs | 6.79 µs | 7.16 µs |
| ruby | 1,052 µs | 1,123 µs | 39.1 µs | 41.7 µs |

A parse after one key of yql takes longer than a first parse. This
measurement did not find the cause.

## The result

The Go backend wrote the 34 grammar packages again on 2026-12-11. Their
`parser.go` files take 13 MB in all. The measurements ran on the same
machine as above.

A stripped program that imports transit alone is 1.59 MB. The table below
gives what each grammar package of usql adds to it. One grammar package adds
about 0.3 MB that does not depend on its tables: the code of
`compress/flate`, `node-types.json` and the names of the symbols.

| Grammar package | Before | After |
| --- | --- | --- |
| surrealdb | 5.19 MB | 0.56 MB |
| neo4j | 4.82 MB | 0.38 MB |
| oracle | 3.29 MB | 0.66 MB |
| ydb | 3.18 MB | 0.50 MB |
| postgres | 2.08 MB | 0.56 MB |
| clickhouse | 1.82 MB | 0.49 MB |
| sqlserver | 1.50 MB | 0.50 MB |
| duckdb | 1.26 MB | 0.44 MB |
| sql | 1.22 MB | 0.44 MB |
| trino | 1.00 MB | 0.41 MB |
| mysql | 0.94 MB | 0.41 MB |
| sqlite3 | 0.60 MB | 0.36 MB |
| cql | 0.39 MB | 0.33 MB |
| plpgsql | 0.38 MB | 0.32 MB |
| usql | 0.27 MB | 0.30 MB |
| All 15 | 24.42 MB | 2.50 MB |

The first call of `Language` unpacks the tables. The table gives the median
of three runs of a new process, and the heap that the language keeps.

| Grammar | First call | Heap |
| --- | --- | --- |
| surrealdb | 3.8 ms | 4.94 MB |
| oracle | 5.2 ms | 3.03 MB |
| ydb | 2.5 ms | 2.94 MB |
| postgres | 2.8 ms | 1.83 MB |
| sqlserver | 2.6 ms | 1.24 MB |

The pack holds the dense parse table as the bytes of its `Uint16Table`, so
`Unpack` copies it once. A first form that read each value took 7.4 ms and
allocated 18.7 MB for surrealdb. This form takes 3.0 ms and allocates
9.8 MB.

The speed of a parse did not change. The benchmark above gave a change from
12 percent less time on postgres to 2.4 percent more time on oracle, which
is within the noise of the machine. The tests of `test/cgrammar` compare
the trees of the grammar packages with those of the C runtime, and they
pass.
