# D160. The highlight test and the upstream tool

Status: Decided, amends D80.

The maintainer asked on 2026-12-19 to compare the highlight test of the port
with the upstream tool, and to find what upstream does with a capture whose
name starts with `_`.

## A capture that starts with `_`

`tree-sitter test` builds its loader with `use_all_highlight_names = true`
(`crates/loader/src/loader.rs`). So each capture name is a highlight name,
and `_op` is one too. The highlight test of `internal/grammartest` does the
same, so it already matches upstream. The command `transit` drops such a
capture, as `tree-sitter highlight` does, because that command configures
the highlighter with the names of a theme. A highlight test that asserts a
name on a node that a `_` capture also holds fails in both tools with the
same message.

The highlighter colors a node with the first pattern that captures it. For
each later match on the same node, it removes the match with its other
captures (`highlight.rs`, lines 1207 to 1225). The port does the same.

## The comparison

On 2026-12-19, the port and the upstream tool at `e7d9f6d4` ran on the 60
folders of `test/highlight` in the cache of the golden harness:

1. In 46 folders, both pass.
2. In 5 folders, both fail with the same first failure: nix, fish, fortran,
   tcl and cpon. The fault is in the grammar or in upstream.
3. In 5 folders, the query names a node type that the grammar does not have
   when it is generated again from `src/grammar.json`: apex, soql and sosl
   of sfapex, solidity, and sql-bigquery. Both tools fail.
4. In 1 folder, the build fails in both tools: the sql grammar of
   m-novikov, whose scanner is `scanner.cc`.
5. In 3 folders, only the port fails: the fsharp file `signature.fsi`, the
   chatito file `example.chatl` and the xml file `test.dtd`. Upstream picks
   the grammar by the file type of each test file, and the port always takes
   the grammar of the package. `internal/grammartest/test_highlight.go`
   records this difference.

The comparison found one fault of the port, and it is fixed. The row of a
query error was counted over all the query files of a language together.
The port now gives the path of the file and the row in that file, as
`include_path_in_query_error` of upstream does.
`TestHighlightMatchesUpstream` in `test/cgrammar` now runs on 37 grammars.
