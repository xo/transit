# D159. The small grammars of tier 3

Status: Decided.

The maintainer asked on 2026-12-18 for the small grammars of tier 3 of the
backlog item "Write small grammars for the code blocks of Markdown" in
`docs/BACKLOG.md`. The grammars follow the rules of D157 and D158. No
language of tier 3 has a fixture grammar, so each grammar takes the name of
its language. The command `transit` adds a language for each one.

## The grammars

Tier 3 has 20 rows and 28 languages, because one row holds SCSS and Less,
one holds Vue and Svelte, and one holds seven languages. These are the sizes
on 2026-12-18. None of the grammars has an external scanner.

| Package | Language of Linguist | `parser.go` | Parse states | Large states |
| --- | --- | --- | --- | --- |
| `grammars/dart` | Dart | 43,586 bytes | 78 | 34 |
| `grammars/r` | R | 24,137 bytes | 52 | 32 |
| `grammars/scala` | Scala | 38,164 bytes | 70 | 34 |
| `grammars/cmake` | CMake | 21,385 bytes | 54 | 7 |
| `grammars/mermaid` | Mermaid | 35,633 bytes | 20 | 19 |
| `grammars/tex` | TeX | 48,619 bytes | 240 | 53 |
| `grammars/perl` | Perl | 153,958 bytes | 177 | 103 |
| `grammars/elixir` | Elixir | 39,562 bytes | 83 | 48 |
| `grammars/groovy` | Groovy and Gradle | 42,676 bytes | 87 | 43 |
| `grammars/http` | HTTP | 24,962 bytes | 69 | 2 |
| `grammars/regex` | Regular Expression | 18,790 bytes | 46 | 23 |
| `grammars/csv` | CSV and TSV | 8,362 bytes | 19 | 5 |
| `grammars/scss` | SCSS | 31,152 bytes | 107 | 4 |
| `grammars/less` | Less | 40,503 bytes | 217 | 2 |
| `grammars/vue` | Vue | 22,792 bytes | 88 | 2 |
| `grammars/svelte` | Svelte | 27,269 bytes | 115 | 2 |
| `grammars/solidity` | Solidity | 37,637 bytes | 69 | 41 |
| `grammars/haskell` | Haskell | 26,013 bytes | 40 | 24 |
| `grammars/dot` | Graphviz (DOT) | 15,381 bytes | 31 | 22 |
| `grammars/objc` | Objective-C | 43,421 bytes | 53 | 33 |
| `grammars/zig` | Zig | 27,705 bytes | 52 | 32 |
| `grammars/nix` | Nix | 22,242 bytes | 66 | 39 |
| `grammars/ocaml` | OCaml | 32,555 bytes | 55 | 34 |
| `grammars/erlang` | Erlang | 32,380 bytes | 123 | 81 |
| `grammars/fsharp` | F# | 52,994 bytes | 178 | 100 |
| `grammars/clojure` | Clojure and edn | 36,938 bytes | 54 | 50 |
| `grammars/julia` | Julia | 34,323 bytes | 69 | 40 |
| `grammars/asm` | Assembly | 15,524 bytes | 36 | 9 |

The injection queries join them to the other small grammars:

1. `vue` and `svelte` give a `<script>` to `javascriptlite`, or to
   `typescriptlite` when its `lang` names TypeScript. They give a
   `<style>` to `css`, `scss` or `less`, as its `lang` names. `vue` also
   gives the value of each directive and each `{{ }}` to `javascriptlite`,
   and `svelte` gives each `{...}` to `javascriptlite`.
2. `http` gives a body to `jsonlite`, `xml` or `htmllite`, as the header
   `Content-Type` names.
3. `tex` gives the text of `\begin{minted}{<language>}` to the grammar
   that its first argument names.
4. `dot` gives an HTML label to `htmllite`.

The highlight query of `csv` gives each of the first eight columns a color
of its own. It costs about 40% more time to match the query on a large
file.

`docs/BACKLOG.md` lists the forms that each grammar leaves out (D147).

## The command

The command has 82 languages. In it, `h` stays a file of C, although
`objc` also reads it. A stripped binary of the command for linux/amd64,
built with `-trimpath -ldflags='-s -w'`, is 12,493,063 bytes. With the
grammars of tier 2 and 54 languages, it was 12,099,847 bytes.
