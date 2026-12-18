# D162. The decoders and the trees at ABI 14

Status: Decided.

The maintainer asked on 2026-12-19 to compare the decoders of the runtime with
the C decoders, and the trees at ABI 14 with the C trees.

## The decoders

The decoders of `lib/src/unicode.h` move from `lexer.go` to the internal
package `internal/decode`, in `unicode.go`, as `decode.UTF8`,
`decode.UTF16LE`, `decode.UTF16BE` and `decode.Error`. The test module can
call an internal package of the root module, and it cannot call an
unexported function of the root package. The code of the decoders does not
change, and the root module exports no new API. This is the one place where
a header of `lib/src` is not ported in a file of the root package (hard
rule 5).

`TestDecodersMatchC` in `test/cgrammar` decodes every sequence of 1 to 4
bytes with `U8_NEXT`, `U16_NEXT_LE` and `U16_NEXT_BE` of C, and with the Go
decoders. On 2026-12-19, all of about 4.3 billion sequences for each encoding
gave the same code point and the same size. The empty sequence is left out,
because `U8_NEXT` reads the first byte before it checks the length.

## The trees at ABI 14

`test/cgrammar` also builds the C grammars at ABI 14, in the cache folder
`cgrammar-abi14`, and `TestFixtureTreesMatchCABI14` and
`TestFixtureEditsMatchCABI14` compare the trees. On 2026-12-19, every tree of
the 1,799 corpus inputs of the 17 fixture grammars matched the C tree, after
the edits too.
