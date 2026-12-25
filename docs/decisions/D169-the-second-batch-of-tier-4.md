# D169. The second batch of tier 4

Status: Decided.

The maintainer asked on 2026-12-25 for highlighting of the languages in the
backlog that had none, and approved a second batch of 40 languages of tier 4
of the backlog item "Write small grammars for the code blocks of Markdown" in
`docs/BACKLOG.md`. The grammars follow the rules of D157, D158, D159 and
D167. Each grammar takes the name of its language. Some of the languages also
have a grammar of another project in the golden set, such as `hlsl`, `cuda`,
`just` and `blade`. As for `elm`, `grammars/grammars.json` then holds two
entries of one name, and the package takes the entry of xo.

## The grammars

These are the sizes on 2026-12-25. None of the grammars has an external
scanner.

| Package | Language of Linguist | `parser.go` | Parse states | Large states |
| --- | --- | --- | --- | --- |
| `grammars/pug` | Pug | 48,406 bytes | 180 | 2 |
| `grammars/haml` | Haml | 29,697 bytes | 92 | 2 |
| `grammars/slim` | Slim | 39,547 bytes | 145 | 2 |
| `grammars/blade` | Blade | 45,492 bytes | 39 | 20 |
| `grammars/astro` | Astro | 26,659 bytes | 109 | 2 |
| `grammars/mdx` | MDX | 74,082 bytes | 132 | 6 |
| `grammars/mustache` | Mustache | 12,880 bytes | 59 | 2 |
| `grammars/smarty` | Smarty | 21,641 bytes | 73 | 17 |
| `grammars/razor` | HTML+Razor | 145,075 bytes | 595 | 150 |
| `grammars/stylus` | Stylus | 75,906 bytes | 78 | 66 |
| `grammars/wgsl` | WGSL | 23,152 bytes | 73 | 41 |
| `grammars/hlsl` | HLSL | 44,916 bytes | 137 | 95 |
| `grammars/metal` | Metal | 42,539 bytes | 137 | 95 |
| `grammars/cuda` | Cuda | 65,787 bytes | 226 | 157 |
| `grammars/webassembly` | WebAssembly | 32,416 bytes | 40 | 24 |
| `grammars/bicep` | Bicep | 36,173 bytes | 148 | 51 |
| `grammars/cue` | CUE | 51,885 bytes | 194 | 5 |
| `grammars/kdl` | KDL | 19,733 bytes | 55 | 7 |
| `grammars/just` | Just | 55,643 bytes | 330 | 2 |
| `grammars/meson` | Meson | 19,969 bytes | 51 | 29 |
| `grammars/puppet` | Puppet | 47,498 bytes | 210 | 49 |
| `grammars/rego` | Open Policy Agent | 21,421 bytes | 74 | 40 |
| `grammars/nextflow` | Nextflow | 51,073 bytes | 131 | 67 |
| `grammars/properties` | Java Properties | 9,367 bytes | 19 | 7 |
| `grammars/ninja` | Ninja | 17,324 bytes | 70 | 2 |
| `grammars/ada` | Ada | 32,936 bytes | 48 | 30 |
| `grammars/cobol` | COBOL | 92,048 bytes | 30 | 20 |
| `grammars/abap` | ABAP | 79,636 bytes | 44 | 37 |
| `grammars/apex` | Apex | 50,026 bytes | 100 | 68 |
| `grammars/gdscript` | GDScript | 31,648 bytes | 66 | 38 |
| `grammars/haxe` | Haxe | 29,348 bytes | 57 | 32 |
| `grammars/v` | V | 34,626 bytes | 126 | 67 |
| `grammars/odin` | Odin | 27,541 bytes | 51 | 31 |
| `grammars/rescript` | ReScript | 40,908 bytes | 132 | 48 |
| `grammars/purescript` | PureScript | 24,855 bytes | 41 | 25 |
| `grammars/asciidoc` | AsciiDoc | 105,335 bytes | 181 | 4 |
| `grammars/org` | Org | 88,688 bytes | 189 | 4 |
| `grammars/typst` | Typst | 52,904 bytes | 219 | 29 |
| `grammars/bibtex` | BibTeX | 17,508 bytes | 61 | 2 |
| `grammars/plantuml` | PlantUML | 115,434 bytes | 137 | 17 |

The injection queries join them to the other small grammars:

1. `blade`, `mustache`, `smarty` and `razor` give the text between their tags
   to `htmllite`, as one combined layer. `blade` gives its PHP to `phplite`.
   `razor` reads C# itself, because it must find where HTML starts in a block.
   So its `parser.go` is the largest of the batch.
2. `astro` gives its code to `typescriptlite` and its styles to `css`, `scss`,
   `sass` or `less`. `mdx` gives its code to `javascriptlite` and its front
   matter to `yaml`.
3. `pug` gives its code to `javascriptlite`, and `haml` and `slim` give theirs
   to `rubylite`. Each one gives a filter to the grammar that the filter
   names.
4. `mdx`, `asciidoc`, `org`, `typst` and `puppet` give a block to the grammar
   that the block names.
5. `just`, `ninja` and `nextflow` give their commands to `shell`. A script of
   `just` or `nextflow` with a `#!` line goes to the grammar of that line.
6. `rescript` gives `%raw` to `javascriptlite` and `%graphql` to
   `graphqllite`. `cobol` gives `EXEC SQL` to `sql`. `plantuml` gives its
   JSON, YAML, DOT and LaTeX to the grammars of those languages.

`docs/BACKLOG.md` lists the forms that each grammar leaves out (D147).

## The command

The command has 157 languages. An extension that a language of the command
already has stays with that language, as D167 says: `pp` with `pascal` and not
`puppet`, `v` with `verilog` and `vsh` with `glsl` and not `v`, and `cls` with
`tex` and not `apex`. The fence words `puppet`, `pp`, `v` and `apex` find the
new languages. `asc` is not an extension of AsciiDoc, because the files of PGP
use it. `wasm` is not an extension of WebAssembly, because such a file is binary.

An extension can have two parts now, such as `blade.php` and `haml.deface`. The
command tries the longest extension of a file name first, so
`page.blade.php` is Blade, and `page.min.php` is PHP.

A stripped binary of the command for linux/amd64, built with `-trimpath
-ldflags='-s -w'`, is 13,746,336 bytes. With the grammars of the first batch
and 117 languages, it was 13,025,543 bytes.

## A fault that the work found

The grammar `markdown` still used `{n,}` in the patterns of its fences, which
the upstream tool reads as exactly n (D167). A fence that a longer fence
closes did not close, so the rest of the document was code. A fence of six or
more backticks was an error. The patterns are now `{n}` and then `*`, and the
corpus of `markdown` holds three cases for them.
