# transit
<!-- <- punctuation.special -->
<!--^ markup.heading.1 -->

## Install
<!-- ^ markup.heading.2 -->

Some **strong** and *em* text with `code` and ~~gone~~.
<!-- ^ markup.strong -->
<!--                ^ markup.italic -->
<!--                               ^ markup.raw -->
<!--                                          ^ markup.strikethrough -->

See [the docs](docs/README.md "Docs") and <https://example.com> &amp; \*.
<!--^ markup.link.label -->
<!--           ^ markup.link.url -->
<!--                          ^ string -->
<!--                                      ^ markup.link.url -->
<!--                                                            ^ character.special -->
<!--                                                                  ^ string.escape -->

A <b>tag</b>, an ![image](a.png) and a [ref][r].
<!--             ^ markup.link.label -->
<!--                                        ^ markup.link.label -->

- [x] done
<!-- <- punctuation.special -->
1. first
<!-- <- punctuation.special -->
> quoted
<!-- <- punctuation.special -->

| a | b |
<!-- <- punctuation.delimiter -->
|---|---|
<!-- <- punctuation.special -->

[r]: https://example.com
<!-- <- markup.link.label -->
<!-- ^ markup.link.url -->

```go
fmt.Println("hi")
```
<!-- <- punctuation.delimiter -->

***
<!-- <- punctuation.special -->
