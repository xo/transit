# D173. The third batch of tier 4

Status: Decided, amended by D175.

The maintainer asked on 2026-12-25 for a third batch of languages of tier 4 of
the backlog item "Write small grammars for the code blocks of Markdown" in
`docs/BACKLOG.md`, and approved these 40. No language of the command colored
them before. The grammars follow the rules of D157, D158, D159, D167
and D169. Each grammar takes the name of its language. Some of the languages
also have a grammar of another project in the golden set, such as `agda`,
`luau`, `hare`, `heex`, `po`, `capnp` and `linkerscript`. As for `elm`,
`grammars/grammars.json` then holds two entries of one name, and the package
takes the entry of xo.

## The grammars

These are the sizes on 2026-12-25. None of the grammars has an external
scanner.

| Package | Language of Linguist | `parser.go` | Parse states | Large states |
| --- | --- | --- | --- | --- |
| `grammars/standardml` | Standard ML | 26,914 bytes | 41 | 25 |
| `grammars/fennel` | Fennel | 33,242 bytes | 34 | 30 |
| `grammars/forth` | Forth | 84,125 bytes | 26 | 19 |
| `grammars/smalltalk` | Smalltalk | 56,797 bytes | 32 | 31 |
| `grammars/wolfram` | Wolfram Language | 90,987 bytes | 93 | 60 |
| `grammars/lean` | Lean 4 | 64,345 bytes | 66 | 40 |
| `grammars/rocq` | Rocq Prover | 58,313 bytes | 67 | 36 |
| `grammars/agda` | Agda | 36,332 bytes | 31 | 24 |
| `grammars/idris` | Idris | 34,738 bytes | 51 | 29 |
| `grammars/tla` | TLA | 54,746 bytes | 120 | 110 |
| `grammars/applescript` | AppleScript | 65,043 bytes | 42 | 26 |
| `grammars/autohotkey` | AutoHotkey | 62,060 bytes | 200 | 63 |
| `grammars/vbscript` | VBScript | 29,093 bytes | 31 | 21 |
| `grammars/actionscript` | ActionScript | 30,141 bytes | 66 | 39 |
| `grammars/sas` | SAS | 78,807 bytes | 275 | 25 |
| `grammars/hack` | Hack | 54,747 bytes | 133 | 58 |
| `grammars/vala` | Vala | 48,273 bytes | 78 | 41 |
| `grammars/luau` | Luau | 30,812 bytes | 69 | 37 |
| `grammars/mojo` | Mojo | 46,259 bytes | 104 | 57 |
| `grammars/hare` | Hare | 32,230 bytes | 52 | 33 |
| `grammars/opencl` | OpenCL | 53,698 bytes | 139 | 97 |
| `grammars/llvm` | LLVM | 89,281 bytes | 84 | 78 |
| `grammars/gas` | Unix Assembly | 26,515 bytes | 55 | 9 |
| `grammars/linkerscript` | Linker Script | 64,048 bytes | 58 | 48 |
| `grammars/openscad` | OpenSCAD | 18,343 bytes | 51 | 32 |
| `grammars/freemarker` | FreeMarker | 35,208 bytes | 131 | 2 |
| `grammars/velocity` | Velocity Template Language | 29,713 bytes | 94 | 8 |
| `grammars/jsp` | Java Server Pages | 18,331 bytes | 70 | 2 |
| `grammars/heex` | HTML+EEX | 29,781 bytes | 99 | 2 |
| `grammars/gotemplate` | Go Template | 15,011 bytes | 23 | 14 |
| `grammars/wikitext` | Wikitext | 85,998 bytes | 200 | 4 |
| `grammars/roff` | Roff | 52,559 bytes | 184 | 3 |
| `grammars/textile` | Textile | 104,719 bytes | 89 | 18 |
| `grammars/po` | Gettext Catalog | 23,659 bytes | 39 | 4 |
| `grammars/pod` | Pod | 61,130 bytes | 372 | 22 |
| `grammars/jq` | jq | 17,394 bytes | 53 | 29 |
| `grammars/apacheconf` | ApacheConf | 45,889 bytes | 94 | 2 |
| `grammars/antlr` | ANTLR | 32,807 bytes | 87 | 8 |
| `grammars/ebnf` | EBNF | 22,072 bytes | 9 | 8 |
| `grammars/capnp` | Cap'n Proto | 15,437 bytes | 35 | 23 |

The injection queries join them to the other small grammars:

1. `freemarker`, `velocity`, `jsp` and `gotemplate` give the text between
   their tags to `htmllite`, as one combined layer. `jsp` gives its Java to
   `javalite`. `gotemplate` also has the query `injections-yaml.scm`, which
   gives the text to `yaml`, for a chart of Helm. The command does not use it.
2. `heex` reads the HTML itself, as `astro` does, because `htmllite` does not
   read a tag such as `<.form>`. It gives its code to `elixir`, its scripts to
   `javascriptlite` and its styles to `css`.
3. `wikitext` and `textile` give a block to the grammar that the block names.
   `wikitext` gives a formula to `tex`. `pod` gives the code after `=cut` to
   `perl`.
4. `antlr` gives an action to the grammar of the language that `options`
   names. `agda` gives a `FOREIGN` pragma to `haskell` or `javascriptlite`.
   `hack` gives a heredoc to the grammar that its delimiter names.
5. `sas` gives each statement of `proc sql` to `sql`. `applescript` gives
   `do shell script` to `shell` and `do JavaScript` to `javascriptlite`.

`docs/BACKLOG.md` lists the forms that each grammar leaves out (D147).

## The command

The command has 197 languages. An extension that a language of the command
already has stays with that language, as D167 says: `v` with `verilog` and not
`rocq`, `m` with `objc` and not `wolfram`, `fs` with `fsharp` and not `forth`,
`cl` with `commonlisp` and not `opencl`, `hh` with `cpp` and not `hack`, and
`tpl` with `smarty` and not `gotemplate`. The file `_helpers.tpl` of Helm is a
template of Go.

The word `gas` and the extension `s` are the one exception. They were with
`asm`, which has the common forms of both syntaxes. They are now with `gas`,
because a file `.s` holds the syntax of the assembler of GNU, and Linguist has
the word `gas` for Unix Assembly. The two grammars differ in the sign `;`. In
`asm` it starts a comment, as in NASM, and in `gas` it separates two
statements.

`scpt` is not an extension of AppleScript, because such a file is binary. `ms`
and `me` are not extensions of Roff, because other files use them.

A stripped binary of the command for linux/amd64, built with `-trimpath
-ldflags='-s -w'`, is 14,491,808 bytes. With the grammars of the second batch
and 157 languages, it was 13,746,336 bytes.
