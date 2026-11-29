# D146. A table from a fence word to a language

Status: Decided.

blitz passes the first word of the info string of a Markdown fence to its
highlight hook, such as `sh`, `yml` or `rust,ignore`. Its peer asked for one
table that maps that word to a grammar. The table comes from the names, the
aliases and the extensions in `languages.yml` of Linguist, which GitHub
uses too. `languages.yml` has the MIT license. Question 114 asked whether
transit gives this table, and in which package.

The maintainer decided on 2026-11-30:

1. transit gives the table, in a small package of its own in the root
   module, such as `github.com/xo/transit/fence`.
2. The package has a function `Lookup`. It takes the fence word and returns
   the canonical name of its language. It lowercases the word and cuts it at
   the first `,`, `{` or space before it looks up the word.
3. The package returns a name, not a grammar. It imports no grammar package,
   so the root module still imports only the Go standard library (D11). The
   consumer maps each name to the grammar packages that it imports.
4. A command in `test/cmd` writes the table from `languages.yml`, as
   `test/cmd/chromastyles` writes the styles. The table is then a file that a
   command writes, which hard rule 7 of `AGENTS.md` covers.
