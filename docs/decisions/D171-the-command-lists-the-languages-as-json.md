# D171. The command lists the languages as JSON

Status: Decided, amends D149.

The site of transit shows the Go package and the source repository of each
language. `transit languages` does not print them, so the site kept a table
by hand (W1 of xo/transit-site).

The maintainer decided on 2026-12-25:

1. `transit languages --json` writes a JSON array with an object for each
   language, in the order of `transit languages`. The keys are `name`,
   `aliases`, `extensions`, `filenames`, `interpreters`, `package` and
   `source`. A list with no items is `[]`.
2. `package` is the import path of the grammar package. `source` is the
   repository that the grammar comes from, which is
   `https://github.com/xo/transit` for a grammar that xo writes.
3. Without `--json`, the output does not change.
