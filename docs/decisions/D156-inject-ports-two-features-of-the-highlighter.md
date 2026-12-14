# D156. inject ports two features of the highlighter

Status: Decided, amends D72.

Two upstream commits add features to `Highlighter::highlight` in
`crates/highlight/src/highlight.rs`, which the package `inject` ports (D27,
D72). Each feature needs a new exported API in `inject`, so the ledger kept
the two commits `pending`. On 2026-12-15, the maintainer decided to port
both, in the order of the ledger. The APIs follow the Rust API of upstream
in idiomatic Go (D24, D25), and they fit the API that `inject` already has.
A caller that gives `Layers` one `[]byte` and no tree gets the same layers
as before.

## The text in chunks

Upstream commit `01096290` takes the text as a `HighlightSource`, which
gives the text in chunks, such as the chunks of a rope. `inject` has this
method:

```go
func (c *Config) LayersInput(ctx context.Context, p *transit.Parser, in transit.Input,
	lookup func(name string) (*Config, bool), opts ...Option) ([]Layer, error)
```

The method has this shape for these reasons:

1. The root package already gives the text of a parse in chunks with
   `transit.Input` and `Parser.ParseInput`. `Layers` and `LayersInput` are
   the same pair as `Parse` and `ParseInput`, so `inject` adds no interface
   of its own.
2. `inject` reads UTF-8 only (D71), so `LayersInput` has no encoding, and
   the `Encoded` source of upstream has no port.
3. The parse of each layer reads the chunks of `in`, as upstream does. The
   queries of the root package take the text as one `[]byte` (D25), and
   upstream gives them the text of a node from the chunks. So `LayersInput`
   reads the whole text once into a new slice for the queries, and the
   `Text` of each layer is that slice. A `transit.Input` can reuse its
   buffer at the next read, so the slice is always a copy.
