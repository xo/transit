# D167. The small grammars of tier 4

Status: Decided.

The maintainer asked on 2026-12-19 to start tier 4 of the backlog item
"Write small grammars for the code blocks of Markdown" in `docs/BACKLOG.md`.
Tier 4 holds every other language of `languages.yml` of Linguist that has a
`tm_scope`, which is 726 languages. So the maintainer chose a first batch:
the languages of tier 4 that are most common in the documents and the
READMEs of a project. The grammars follow the rules of D157, D158 and D159.
No language of the batch has a fixture grammar, so each grammar takes the
name of its language. The command `transit` adds a language for each one.

HTML+ERB is not in the batch, because the command already reads it with the
fixture grammar `embedded_template`.

## The grammars

The batch has 35 grammars. These are the sizes on 2026-12-19. None of the
grammars has an external scanner.

| Package | Language of Linguist | `parser.go` | Parse states | Large states |
| --- | --- | --- | --- | --- |
| `grammars/coffeescript` | CoffeeScript | 43,346 bytes | 86 | 45 |
| `grammars/crystal` | Crystal | 55,570 bytes | 283 | 165 |
| `grammars/nim` | Nim | 31,321 bytes | 56 | 34 |
| `grammars/d` | D | 42,346 bytes | 50 | 31 |
| `grammars/gleam` | Gleam | 19,790 bytes | 55 | 33 |
| `grammars/vbnet` | Visual Basic .NET | 67,053 bytes | 83 | 52 |
| `grammars/vba` | VBA | 42,494 bytes | 31 | 22 |
| `grammars/pascal` | Pascal | 36,329 bytes | 40 | 28 |
| `grammars/fortran` | Fortran and Fortran Free Form | 51,129 bytes | 76 | 46 |
| `grammars/matlab` | MATLAB | 26,199 bytes | 48 | 31 |
| `grammars/scheme` | Scheme and Racket | 34,440 bytes | 33 | 29 |
| `grammars/commonlisp` | Common Lisp | 64,933 bytes | 33 | 29 |
| `grammars/elisp` | Emacs Lisp | 39,824 bytes | 29 | 25 |
| `grammars/prolog` | Prolog | 15,958 bytes | 85 | 18 |
| `grammars/raku` | Raku | 56,313 bytes | 75 | 42 |
| `grammars/vimscript` | Vim script | 19,778 bytes | 92 | 28 |
| `grammars/fish` | fish | 19,065 bytes | 69 | 13 |
| `grammars/nushell` | Nushell | 19,699 bytes | 54 | 27 |
| `grammars/awk` | Awk | 19,027 bytes | 45 | 41 |
| `grammars/tcl` | Tcl | 15,987 bytes | 58 | 13 |
| `grammars/glsl` | GLSL | 33,145 bytes | 61 | 40 |
| `grammars/verilog` | Verilog and SystemVerilog | 74,857 bytes | 49 | 29 |
| `grammars/vhdl` | VHDL | 41,244 bytes | 29 | 20 |
| `grammars/thrift` | Thrift | 19,964 bytes | 52 | 31 |
| `grammars/prisma` | Prisma | 17,077 bytes | 79 | 47 |
| `grammars/jinja` | Jinja | 30,152 bytes | 128 | 77 |
| `grammars/handlebars` | Handlebars | 18,992 bytes | 104 | 2 |
| `grammars/liquid` | Liquid | 20,269 bytes | 27 | 18 |
| `grammars/twig` | Twig | 35,220 bytes | 149 | 89 |
| `grammars/sass` | Sass | 30,935 bytes | 97 | 5 |
| `grammars/gherkin` | Gherkin | 25,277 bytes | 51 | 24 |
| `grammars/jsonnet` | Jsonnet | 21,287 bytes | 52 | 30 |
| `grammars/starlark` | Starlark | 30,681 bytes | 64 | 36 |
| `grammars/rst` | reStructuredText | 35,911 bytes | 93 | 5 |
| `grammars/elm` | Elm | 22,355 bytes | 43 | 24 |

The injection queries join them to the other small grammars:

1. `jinja`, `handlebars`, `liquid` and `twig` give the text between their
   tags to `htmllite`, as one combined layer.
2. `coffeescript` gives the JavaScript in back quotes to `javascriptlite`.
3. `rst` gives the content of the directives `code-block`, `code` and
   `sourcecode` to the grammar that the argument of the directive names.
4. `gherkin` gives a doc string to the grammar that its content type names,
   as in `"""json`.

`docs/BACKLOG.md` lists the forms that each grammar leaves out (D147).

## The command

The command has 117 languages. An extension that a language of the command
already has stays with that language: `cls` with `tex`, `m` with `objc`,
`fs` with `fsharp`, `rest` with `http`, and `pl` and `pm` with `perl`.
The extension `vba` is VBA, not a Vimball of Vim script. `t` is not an
extension of Raku, because the tests of Perl use it. `inc` is not an
extension of Pascal, because other languages use it more.

A stripped binary of the command for linux/amd64, built with `-trimpath
-ldflags='-s -w'`, is 13,025,543 bytes. With the grammars of tier 3 and 82
languages, it was 12,493,063 bytes.

## Two faults that the work found

The work found two faults outside the new grammars:

1. The upstream tool reads a pattern with `{n,}` as exactly n items. In
   `expand_tokens.rs`, the case `(min, None)` builds the n items on the
   state after the pattern, not on the loop. transit ports the fault, as
   hard rule 6 of `AGENTS.md` says. The grammar `markdown` read a thematic
   break such as `*****` as an error, so its patterns are now `{3}` and
   then `*`. A grammar that xo writes must not use `{n,}`.
2. The example that the Go backend writes named a parameter `d`, which
   hid the package of a grammar named `d`. The parameter is now `entry`,
   and each `example_test.go` was generated again.
