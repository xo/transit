# D168. xo writes the highlight query of sparql

Status: Decided, amends D149.

The repository `GordianDziwis/tree-sitter-sparql` has no queries, so the
command `transit` showed a text of SPARQL with no colors. Question 117 asked
whether xo writes a highlight query for it, as D113 did for other grammars.

The maintainer decided on 2026-12-25:

1. xo writes `queries/highlights.scm` for `grammars/sparql`, under the rules
   of D113. The grammar stays the one of its repository.
2. The command `transit` uses the query. With it, each language of the
   command has a highlight query.

## The query

The place of a name with a prefix, such as `foaf:name`, gives its color:

- A predicate is a `property`.
- The class after the keyword `a` and the type of a literal are a `type`.
- The name of a function is a `function.call`.
- Any other name is a `constant`.

The grammar has no token for the operator `!=`. It reads `?a != ?b` as an
error at the `!` and then the operator `=`. The query gives both signs the
color of an operator. The command also marks the error in an SVG image. A
fix needs a change of the grammar, which transit does not make (hard rule 7
of `AGENTS.md`).
