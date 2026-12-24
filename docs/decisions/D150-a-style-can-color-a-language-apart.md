# D150. A style can color a language apart

Status: Decided, amends D65.

On 2026-12-02, the maintainer asked for the style `onedark` of transit to show
Go, SQL and the other languages as a reference Neovim does. The reference
Neovim uses the colorscheme `joshdick/onedark.vim` and the regex syntax of
vim-polyglot, with no tree-sitter. The style `onedark` came from chroma, and
its colors differ.

The reference Neovim colors SQL in another way than the other languages. The
SQL syntax that it uses, `pgsql.vim`, colors most keywords blue, through the
group `sqlKeyword`, and the words that start a statement, such as `SELECT`
and `CREATE`, purple, through `sqlStatement`. The keywords of Go, Python and
the other languages are purple. A style had one entry for `keyword`, so it
could not show both.

The maintainer decided on 2026-12-02:

1. A style can give an entry for one language. Its name is the capture name
   and the name of the language, such as `keyword.sql`. The method
   `LookupLanguage` of the package `styles` tries each form of the capture
   name with the language first, then each form without it: for
   `keyword.operator` in `sql`, it tries `keyword.operator.sql`,
   `keyword.sql`, `keyword.operator` and `keyword`. `Lookup` does not
   change. The command `transit` gives each byte the language of the layer
   that captured it, which is the name of the language in the command.
2. The highlight queries of the SQL grammars that xo writes give the words
   that start a statement the capture `keyword.statement`: sql, postgres,
   mysql, sqlite3, sqlserver, oracle, duckdb, clickhouse, trino and cql. The
   words are the words of `sqlStatement` in `pgsql.vim` that the grammar has
   as tokens, but `BEGIN` and `END`, which also start a block and close a
   `CASE`. The pattern comes last in each query, so it wins over the
   patterns above it. A style without `keyword.statement` colors these words
   as `keyword`.
3. Function names, field names and the names of types that a program
   declares keep the color of plain text where the reference Neovim shows
   them so, because it turns on no highlight options of vim-go.
4. The style `onedark` of `styles/themes` replaces the style `onedark` of
   chroma, and `test/cmd/chromastyles` no longer converts that one.

The colors of `onedark` come from the reference Neovim. A Neovim with no config
of its own loaded `onedark.vim` at commit `47bec7a`, with
`g:onedark_terminal_italics`, and resolved each capture name of
`styles/captures.txt` as the tree-sitter highlighter of Neovim does. A
capture of `variable` got the color of plain text, because only the default
colorscheme of Neovim colors it. Then the reference Neovim, version 0.12.6 with
`init.vim`, opened the samples of the package `samples` for Go, SQL,
PostgreSQL, MySQL, SQLite, Python, JavaScript, TypeScript, Rust, C, C++,
Java, JSON, Bash, Ruby, HTML and PHP, and gave the color of each byte from
its syntax group. For each capture name, the color of most of its bytes in
the languages that are not SQL is its entry. Where one language, or SQL as a
whole, colors a capture name in another color, that language gets an entry
of its own. The entries of SQL are written for each SQL language of the
command.

Two differences stay in Go. The Go grammar captures a type that a program
declares and a built-in type such as `string` as `type`, so both are
yellow, and the reference Neovim shows the first one plain. It colors
`struct` and `interface` cyan, through `goDeclType`, and the Go grammar
captures them as `keyword`, which is purple.
