# D151. xo adds to a copied highlight query

Status: Decided, amends D113.

The highlight query of `tree-sitter-bash`, which `grammars/bash` copies,
captures a string as one node, and captures `${...}`, `$(...)` and
`$((...))` as `embedded`. The grammar parses each part of an interpolation,
such as the variable of `$name` and the operator of `${name:-word}`, but the
query gives them no color, while an editor colors them apart from the string.
Hard rule 7 of `AGENTS.md` forbids an edit of a copied file. On 2026-12-05,
the maintainer asked for the interpolations of bash to have colors.

The maintainer decided on 2026-12-05:

1. xo can write `queries/highlights-xo.scm` in a grammar package whose
   highlight query is copied. Its first comment says that xo wrote it. It
   uses only the capture names of `styles/captures.txt`. The copied files
   stay as the repository of the grammar has them.
2. A consumer reads `highlights-xo.scm` after the queries that the
   `tree-sitter.json` of the grammar lists, so its patterns win for the nodes
   that both capture. The command `transit` does so, and a test of the
   command makes sure that each package with the file lists it last. The
   highlight test of a grammar package reads only the files of
   `tree-sitter.json`, so it does not read the file.
3. When a grammar moves to a new tag, its `highlights-xo.scm` stays.

The file of `grammars/bash` colors the parts of a string, a heredoc or a word
that the shell interpolates:

- In `$name`, the `$` and the name are `variable`, and a special variable,
  such as `$@` or `$#`, is `variable.builtin`.
- In `${name:-word}`, `${` and `}` are `punctuation.special`, the name is
  `variable` and the operator is `keyword.operator`.
- In `$(command)` and `` `command` ``, the delimiters are
  `punctuation.bracket`, and the command keeps its own colors.
- In `$((expression))`, `$((` and `))` are `punctuation.special`, and a
  number is `number`.

The style `onedark` follows Neovim with `onedark.vim` (D150), which colors a
variable of bash red and `${`, `}`, `$((` and `))` yellow. So it has the
entries `variable.bash`, `variable.builtin.bash` and
`punctuation.special.bash`. It no longer has `string.bash`, which gave a
string of bash the color of plain text, because the quotes of a string
outnumbered its text in the samples that D150 measured.

The grammar gives an escape in a string, such as `\n`, no node, so a query
cannot color it.
