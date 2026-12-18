# D165. A layer parses the text of its parent

Status: Decided, amends D111 and D153.

D153 gives a body of a function or of a `DO` block in single quotes to the
grammar `plpgsql`, through `#offset!`. Each quote in such a body is doubled,
so `plpgsql` read `''hi''` as two empty strings and a name, and it gave an
`ERROR` node. An injection query cannot make the quotes single. The
maintainer decided on 2026-12-19 to change `inject` for this.

1. An injected layer parses the `Text` of its parent layer, and not the text
   that `Layers` gets. A layer of a combined injection parses the `Text` of
   the layer that holds it. So a replacement in a parent layer, such as a
   placeholder of usql, reaches its children. The injection queries still
   match the text that `Layers` gets, as D111 says.
2. The `src` argument of a `Replacer` is the `Text` of the parent layer. For
   a child of the root layer, it is the text that `Layers` gets.
3. `WithReplacer` also asks the replacer about a leaf node that the ranges
   of the layer hold only in part. Only the bytes inside the ranges change.
4. `LayersInput` reads the chunks of its input only for a layer whose text
   is the input itself.
5. With no replacer, each layer is the same as the layer of upstream. The
   tests that compare `inject` with the Rust oracle (D71) still pass.

The package `postgres` exports `Replacer`. It changes a `string` whose
parent is a `function_body`, that starts with a plain `'`, and that holds a
quote. It replaces each run of 2k quotes with k quotes and k spaces, so
the length of the text stays the same. `''hi''` becomes `' hi' `. The
package imports no `inject`, because a function of the right signature has
the type `inject.Replacer`.

When the folder of a grammar package holds `replacer.go`, the Go backend
writes a `grammar_test.go` that passes the `Replacer` of the package to
`grammartest.HighlightReplacer`. The command `transit` gives each node to
the replacer of the grammar of that node.

A consumer that also replaces the variables of usql gives each node to
the replacer of the grammar of the node, because `Layers` takes one
replacer. For PostgreSQL, the sample programs in `_example` give the
injection query of `postgres` to the layer of a statement, give the body of
a function or of a `DO` block to `plpgsql`, and give a node of a layer of
`postgres` to `postgres.Replacer`. The test `TestInjectUsqlIntoPostgresBody`
in `test/cgrammar` does the same. The highlight test of a grammar package
also gives each node of a layer of another grammar of the module to the
`Replacer` of that grammar, through the field `Replacer` of
`grammartest.Grammar`. So the highlight test of `plpgsql` gives the layers
of `postgres` to `postgres.Replacer`.
