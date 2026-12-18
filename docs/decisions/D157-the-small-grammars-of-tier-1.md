# D157. The small grammars of tier 1

Status: Decided, amends D145 and D149.

D145 asked for a small grammar for each language of a Markdown code block,
in a module with another name when the language has a fixture grammar. It
named only one such module, `grammars/shell`, next to `grammars/bash`. D149
made the command `transit` highlight with each grammar package of the
repository.

The maintainer decided on 2026-12-18:

1. A small grammar for a language that has a fixture grammar takes the name
   of the fixture and the suffix `lite`. The folder, the package and the
   grammar have the same name: `golite`, `htmllite`, `javascriptlite`,
   `jsonlite`, `pythonlite` and `typescriptlite`. A small grammar for a
   language with no fixture takes the name of the language, such as `yaml`.
   The small grammar for Shell is `shell`, as D145 says.
2. The command `transit` uses the small grammar of a language in place of
   its fixture. It does not import the fixture packages that a small grammar
   replaces: `bash`, `go`, `html`, `javascript`, `jsdoc`, `json`, `python`
   and `typescript`. The fixtures stay in the repository for the tests of
   phase 3 (D145).

## The grammars

xo wrote a small grammar for each language of tier 1 of the backlog item
"Write small grammars for the code blocks of Markdown" in
`docs/BACKLOG.md`. SQL already has the grammar `sql` (D143), so tier 1 needs
15 grammars. They follow the rules of the small grammars of D155. None of
them has an external scanner. These are the sizes on 2026-12-18:

| Package | Language of Linguist | `parser.go` | Parse states | Large states |
| --- | --- | --- | --- | --- |
| `grammars/shell` | Shell | 84,164 bytes | 602 | 46 |
| `grammars/shellsession` | ShellSession | 6,943 bytes | 13 | 7 |
| `grammars/jsonlite` | JSON | 12,188 bytes | 26 | 13 |
| `grammars/yaml` | YAML | 40,346 bytes | 39 | 3 |
| `grammars/javascriptlite` | JavaScript | 44,400 bytes | 150 | 50 |
| `grammars/pythonlite` | Python | 41,500 bytes | 101 | 54 |
| `grammars/typescriptlite` | TypeScript and TSX | 44,400 bytes | 150 | 50 |
| `grammars/htmllite` | HTML | 16,444 bytes | 52 | 2 |
| `grammars/css` | CSS | 25,622 bytes | 85 | 2 |
| `grammars/markdown` | Markdown | 59,439 bytes | 110 | 4 |
| `grammars/dockerfile` | Dockerfile | 24,869 bytes | 50 | 4 |
| `grammars/golite` | Go | 20,701 bytes | 48 | 29 |
| `grammars/diff` | Diff | 18,271 bytes | 52 | 4 |
| `grammars/toml` | TOML | 17,172 bytes | 66 | 2 |
| `grammars/xml` | XML | 22,688 bytes | 70 | 2 |

The grammars `javascriptlite` and `typescriptlite` have the same rules. The
highlight query of `typescriptlite` finds the types from the order of the
items, such as the name after `interface`. So the two parse tables are the
same, and only the queries differ.

The injection queries join the grammars:

1. `shellsession` gives each command to `shell`.
2. `dockerfile` gives the shell form of `RUN`, `CMD` and `ENTRYPOINT` and
   the heredoc of `RUN` to `shell`.
3. `htmllite` gives a `<script>` and an `on` attribute to `javascriptlite`,
   and a `<style>` and a `style` attribute to `css`.
4. `javascriptlite` and `typescriptlite` give a tagged template string to
   `html`, `css`, `sql` or `graphql`.
5. `markdown` gives a fenced code block to the language that the first word
   of its info string names, and inline HTML to `htmllite`.

`docs/BACKLOG.md` lists the forms that each grammar leaves out (D147).

## The command

The command finds a language by its name or an alias. A fence word that is
neither finds the language of its name in Linguist, which `fence.Lookup`
gives (D146). Each language of the command names the languages of Linguist
that it reads. So `{.python}`, `es6` and `rust,ignore` find a language.

The command has 41 languages, 6 more than before, because it drops
`jsdoc` and `tsx` and adds 8 new languages. A stripped binary of the
command for linux/amd64, built with `-trimpath -ldflags='-s -w'`, is
12,804,359 bytes. Before this decision it was 13,246,727 bytes. The gain is
small, because the Go backend already compresses the tables of the fixtures
(D154).
