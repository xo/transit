# D158. The small grammars of tier 2

Status: Decided.

The maintainer asked on 2026-12-18 for the small grammars of tier 2 of the
backlog item "Write small grammars for the code blocks of Markdown" in
`docs/BACKLOG.md`. The grammars follow the rules of D157:

1. A small grammar for a language that has a fixture grammar has the name of
   the fixture and the suffix `lite`: `clite`, `cpplite`, `javalite`,
   `phplite`, `rubylite`, `rustlite` and `graphqllite`. The other grammars
   take the name of their language: `csharp`, `kotlin`, `swift`, `lua`,
   `powershell`, `batchfile`, `makefile`, `ini`, `dotenv`, `gitconfig`,
   `gitignore`, `nginx`, `hcl` and `protobuf`.
2. The command `transit` uses each small grammar in place of its fixture. It
   does not import the fixtures `c`, `cpp`, `java`, `php`, `ruby`, `rust`
   and `graphql`. The language `php_only` leaves the command, because only
   the fixture `php` needs it. `php_only` and `phponly` are aliases of the
   language `php` now.

## The grammars

Tier 2 has 19 rows and 21 languages, because one row holds Dotenv, Git
Config and Ignore List. These are the sizes on 2026-12-18. None of the
grammars has an external scanner.

| Package | Language of Linguist | `parser.go` | Parse states | Large states |
| --- | --- | --- | --- | --- |
| `grammars/rustlite` | Rust | 27,661 bytes | 57 | 35 |
| `grammars/javalite` | Java | 33,001 bytes | 57 | 34 |
| `grammars/csharp` | C# | 64,042 bytes | 116 | 59 |
| `grammars/cpplite` | C++ | 55,892 bytes | 141 | 99 |
| `grammars/clite` | C | 38,267 bytes | 64 | 43 |
| `grammars/phplite` | PHP | 51,782 bytes | 137 | 78 |
| `grammars/rubylite` | Ruby | 94,680 bytes | 236 | 59 |
| `grammars/powershell` | PowerShell | 39,751 bytes | 68 | 40 |
| `grammars/makefile` | Makefile | 53,780 bytes | 208 | 2 |
| `grammars/ini` | INI | 7,229 bytes | 19 | 4 |
| `grammars/kotlin` | Kotlin | 28,672 bytes | 64 | 38 |
| `grammars/swift` | Swift | 34,404 bytes | 69 | 36 |
| `grammars/hcl` | HCL | 36,294 bytes | 221 | 2 |
| `grammars/graphqllite` | GraphQL | 17,908 bytes | 36 | 17 |
| `grammars/nginx` | Nginx | 13,937 bytes | 29 | 8 |
| `grammars/protobuf` | Protocol Buffer | 19,535 bytes | 44 | 26 |
| `grammars/lua` | Lua | 23,676 bytes | 57 | 34 |
| `grammars/batchfile` | Batchfile | 55,456 bytes | 281 | 2 |
| `grammars/dotenv` | Dotenv | 9,171 bytes | 25 | 2 |
| `grammars/gitconfig` | Git Config | 12,246 bytes | 30 | 2 |
| `grammars/gitignore` | Ignore List | 7,446 bytes | 13 | 8 |

The injection queries join them to the grammars of tier 1:

1. `phplite` gives the text outside `<?php ... ?>` to `htmllite`, and a
   heredoc to `sql`, `htmllite`, `jsonlite`, `xml`, `css` or
   `javascriptlite`, as its delimiter names.
2. `rubylite` gives a heredoc to `sql`, `htmllite`, `xml`, `jsonlite`,
   `yaml` or `shell`, as its delimiter names.
3. `makefile` gives each recipe and the argument of `$(shell ...)` to
   `shell`.
4. `hcl` gives a heredoc `JSON` or `POLICY` to `jsonlite`, and a heredoc
   `YAML` to `yaml`.

`docs/BACKLOG.md` lists the forms that each grammar leaves out (D147).

## The command

The command has 55 languages. A stripped binary of the command for
linux/amd64, built with `-trimpath -ldflags='-s -w'`, is 12,099,847 bytes.
At v0.10.0, with the grammars of tier 1, it was 12,804,359 bytes.
