<div align="center">
  <a href="https://transit.xoxo.sh" title="The site of transit">Site</a> |
  <a href="#install" title="Install">Install</a> |
  <a href="#quick-start" title="Quick start">Quick start</a> |
  <a href="#highlighting" title="Highlighting">Highlighting</a> |
  <a href="#more-examples" title="More examples">More examples</a> |
  <a href="#the-command-transit" title="The command transit">Command</a> |
  <a href="#grammars" title="Grammars">Grammars</a> |
  <a href="#differences-from-upstream" title="Differences from upstream">Differences from upstream</a> |
  <a href="https://pkg.go.dev/github.com/xo/transit" title="Go Reference">Reference</a> |
  <a href="#documents" title="Documents">Documents</a> |
  <a href="#license" title="License">License</a>
</div>

<br/>

[![Unit Tests][transit-ci-status]][transit-ci]
[![Go Reference][goref-transit-status]][goref-transit]
[![Releases][release-status]][releases]
[![Discord Discussion][discord-status]][discord]

[transit-ci]: https://github.com/xo/transit/actions/workflows/test.yml "Test CI"
[transit-ci-status]: https://github.com/xo/transit/actions/workflows/test.yml/badge.svg "Test CI"
[goref-transit]: https://pkg.go.dev/github.com/xo/transit "Go Reference"
[goref-transit-status]: https://pkg.go.dev/badge/github.com/xo/transit.svg "Go Reference"
[release-status]: https://img.shields.io/github/v/release/xo/transit?display_name=tag "Latest Release"
[releases]: https://github.com/xo/transit/releases "Releases"
[discord]: https://discord.gg/WDWAgXwJqN "Discord Discussion"
[discord-status]: https://img.shields.io/discord/829150509658013727.svg?label=Discord&logo=Discord&colorB=7289da&style=flat-square "Discord Discussion"

# transit

`transit` is a pure Go port of [tree-sitter][ts]. tree-sitter is a parser
generator and an incremental parsing library. It builds a concrete syntax tree
of a source file, and it updates the tree after an edit without parsing the
whole file again. Editors use it to highlight code and to find structure in
code.

transit exists to serve two `xo` projects. [rline][rline] uses it to
highlight syntax as the user types, and [usql][usql] uses it to complete from
the context at the cursor. transit gives parsing information only.

Every Go package for tree-sitter today uses cgo, and a program that imports
one needs a C compiler for each target. A program that imports transit needs
the Go toolchain and nothing else.

The site, [transit.xoxo.sh][site], has tutorials, guides, and a picture of
each language and each style.

## Install

transit needs Go 1.27.1 or later. Get the runtime, and the package of each
grammar that your program parses:

```sh
go get github.com/xo/transit
go get github.com/xo/transit/grammars/json
```

The runtime imports only the Go standard library. Each grammar is a module
of its own, so your program builds only the grammars that it imports.
[Grammars](#grammars) lists them. The colors of the highlighting are in the
module `github.com/xo/transit/styles`, which you get in the same way.

## Quick start

This program parses a text of JSON and prints its tree as an S-expression.
It is the example `Example_parse` of the package `grammars/json`:

```go
package main

import (
	"context"
	"fmt"
	"log"

	"github.com/xo/transit"
	"github.com/xo/transit/grammars/json"
)

func main() {
	src := []byte(`{"name": "transit", "tags": [1, 2]}`)
	parser := transit.NewParser()
	if err := parser.SetLanguage(json.Language()); err != nil {
		log.Fatal(err)
	}
	tree, err := parser.Parse(context.Background(), src, nil)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println(tree.RootNode())
}
```

It prints:

```text
(document (object (pair key: (string (string_content)) value: (string (string_content))) (pair key: (string (string_content)) value: (array (number) (number)))))
```

A `Node` gives its kind, its position, its text, its parent, its children
and its fields. The example `Example_fields` of `grammars/json` reads each
pair of an object by its fields:

```go
object, _ := tree.RootNode().NamedChild(0)
for pair := range object.NamedChildren() {
	key, _ := pair.ChildByFieldName("key")
	value, _ := pair.ChildByFieldName("value")
	fmt.Printf("%s = %s (%s)\n", key.Text(src), value.Text(src), value.Kind())
}
```

A text with a syntax error still gives a tree. `Node.HasError` says that
the tree holds an `ERROR` or a `MISSING` node, and `Example_errors` of
`grammars/json` finds each one.

## Highlighting

Each grammar package holds the queries of its grammar in `Queries`, such as
`queries/highlights.scm`. A highlight query gives a capture name, such as
`keyword` or `string`, to each node that it matches. The module `styles`
gives a color to each capture name. It bundles the styles of chroma and
other styles, in dark and light forms.

These images show the samples of three grammars in the style `onedark`,
which is dark, and the style `github`, which is light. The body of the
PostgreSQL function is in PL/pgSQL, and the grammar `plpgsql` highlights it
through an injection. The third image is the input of usql, with its meta
commands and variables:

![PostgreSQL in the styles onedark and github](docs/images/lang-postgres.svg)

![Go in the styles onedark and github](docs/images/lang-go.svg)

![The input of usql in the styles onedark and github](docs/images/lang-usql.svg)

The command `transit` draws these images, as [The command
transit](#the-command-transit) says. It can draw the sample of each language
in each style. To draw these three again, run this command in the root of
the repository:

```sh
(cd cmd/transit && for l in postgres go usql; do go run . preview -f svg --styles onedark,github --columns 2 $l > ../../docs/images/lang-$l.svg; done)
```

This code highlights the Go code
`func (c Circle) Area() float64 { return math.Pi * c.R * c.R }` with the
highlight query of the package `grammars/go`, and gives each capture the
color of the style `onedark`. It comes from `Example_highlight` of
`grammars/go`. `Captures` gives the
captures in the order of the text, which is the order that a highlighter
needs:

```go
text, err := golang.Queries.ReadFile("queries/highlights.scm")
if err != nil {
	log.Fatal(err)
}
query, err := transit.NewQuery(golang.Language(), string(text))
if err != nil {
	log.Fatal(err)
}
style, ok := styles.Get("onedark")
if !ok {
	log.Fatal("no style onedark")
}
names := query.CaptureNames()
cursor := transit.NewQueryCursor()
for m, i := range cursor.Captures(context.Background(), query, tree.RootNode(), src) {
	c := m.Captures[i]
	name := names[c.Index]
	fmt.Printf("%-16s %-8s %s\n", name, c.Node.Text(src), style.Lookup(name).Fg)
}
```

```text
keyword          func     #c678dd
variable         c        #abb2bf
type             Circle   #e5c07b
function.method  Area     #61afef
...
```

To write the text to a terminal, give the first capture of each node the
color of its entry, and write the text between the captures with no color.
`Example_ansi` of `grammars/go` does it with 24-bit colors.
`Color.To256` and `Color.To16` reduce a color for a terminal with fewer
colors:

```go
if fg := style.Lookup(name).Fg; fg.IsSet() {
	r, g, bl := fg.RGB()
	fmt.Fprintf(&b, "\x1b[38;2;%d;%d;%dm%s\x1b[0m", r, g, bl, n.Text(src))
} else {
	b.WriteString(n.Text(src))
}
```

A program compiles a query once and shares it, because a query costs much
more to compile than to run.

## More examples

Each example below is an example function of a package, and `go test` runs
it. The full code of each one is in the package, and
[pkg.go.dev](https://pkg.go.dev/github.com/xo/transit) shows it.

### Queries and captures

A query finds the nodes that match a pattern. `Matches` evaluates the
predicates of the query, such as `#eq?`, and gives only the matches that
pass. `Example_matches` of `grammars/json` finds each pair whose key is
`id`:

```go
query, err := transit.NewQuery(json.Language(), `(pair
  key: (string (string_content) @key)
  value: (_) @value
  (#eq? @key "id"))`)
if err != nil {
	log.Fatal(err)
}
value, _ := query.CaptureIndexForName("value")
cursor := transit.NewQueryCursor()
for m := range cursor.Matches(context.Background(), query, tree.RootNode(), src) {
	for _, c := range m.Captures {
		if c.Index == value {
			fmt.Printf("id %s at byte %d\n", c.Node.Text(src), c.Node.StartByte())
		}
	}
}
```

### Editing and parsing again

After an edit, tell the old tree about the edit with `Tree.Edit`, and parse
the new text with the old tree. The parser reuses the parts of the old tree
that did not change. `Tree.ChangedRanges` gives the ranges whose syntax
changed, so a line editor highlights only those ranges again. This comes
from `Example_edit` of `grammars/json`:

```go
// Insert `, "three"` at byte 5 of `[1, 2]`, before the `]`.
insert := []byte(`, "three"`)
newSrc := slices.Concat(src[:5], insert, src[5:])
tree.Edit(transit.InputEdit{
	StartByte:   5,
	OldEndByte:  5,
	NewEndByte:  5 + len(insert),
	StartPoint:  transit.Point{Row: 0, Column: 5},
	OldEndPoint: transit.Point{Row: 0, Column: 5},
	NewEndPoint: transit.Point{Row: 0, Column: 5 + len(insert)},
})
newTree, err := parser.Parse(ctx, newSrc, tree)
if err != nil {
	log.Fatal(err)
}
for _, r := range tree.ChangedRanges(newTree) {
	fmt.Printf("changed: %s\n", newSrc[r.StartByte:r.EndByte])
}
```

`ExampleInputEdit` of the root package computes the points of an edit on a
text of several rows.

### Walking a tree with a cursor

A `TreeCursor` walks a tree, and it is faster than `Node.Child` for a walk
of many nodes. `Example_treeCursor` of `grammars/json` prints each named
node with its field name:

```go
cursor := tree.Walk()
for {
	if n := cursor.Node(); n.IsNamed() {
		field := cursor.FieldName()
		if field != "" {
			field += ": "
		}
		fmt.Printf("%*s%s%s %q\n", 2*cursor.Depth(), "", field, n.Kind(), n.Text(src))
	}
	if cursor.GotoFirstChild() {
		continue
	}
	for !cursor.GotoNextSibling() {
		if !cursor.GotoParent() {
			return
		}
	}
}
```

### Injections

An injection is a part of a text in another language, such as a script in
HTML, or the body of a PostgreSQL function in PL/pgSQL. The package
`github.com/xo/transit/inject` reads the injection query of each grammar,
and parses each injection as a layer of its own. `Example_layers` of
`grammars/postgres/postgres` parses a function whose body is in PL/pgSQL:

```go
lookup := lookup() // gives the *inject.Config of "postgres" and of "plpgsql"
config, _ := lookup("postgres")
layers, err := config.Layers(context.Background(), transit.NewParser(), src, lookup)
if err != nil {
	log.Fatal(err)
}
for _, l := range layers {
	// The range of the root layer ends at the largest offset, so the
	// text of a range ends at the end of src at most.
	var texts []string
	for _, r := range l.Ranges {
		texts = append(texts, strings.TrimSpace(string(src[r.StartByte:min(r.EndByte, len(src))])))
	}
	fmt.Printf("%d %-8s %q\n", l.Depth, l.Name, texts)
}
```

The layers are the function in `postgres`, its body in `plpgsql`, and each
expression of the body in `postgres` again. `Example_layers` of
`grammars/html` parses HTML with a script, and `Example_replacer` of the
same package replaces the text of a template tag before the layer is parsed.

### The usql grammar and the options of a dialect

The package `github.com/xo/transit/grammars/usql` reads the input of usql:
SQL statements, meta commands such as `\d`, and variables such as `:name`.
`usql.LanguageFor` gives the grammar with the options of a SQL dialect.
`Example_languageFor` of `grammars/usql` splits a script of Oracle into its
statements. With the options of Oracle, a procedure and an anonymous block
are each one statement:

```go
oracle := usql.Options{BlockComments: true, BeginEndBlocks: true, AnonymousBlocks: true, DashComments: true}
language := usql.LanguageFor(oracle)
```

The example parses the script with that language, as the quick start
does, and prints the first line of each statement:

```go
for n := range tree.RootNode().NamedChildren() {
	if n.Kind() != "statement" {
		continue
	}
	// print the first line of the statement
	text, _, _ := bytes.Cut([]byte(n.Text(src)), []byte("\n"))
	fmt.Printf("  %d: %s\n", n.StartPoint().Row+1, text)
}
```

`Example_cursor` of the same package finds whether a cursor is in a meta
command, in a variable or in a SQL statement.

### Completion with StatesAt

`Parser.StatesAt` gives the parse states at a byte offset, before the
parser recovers from an error. The lookahead iterator of each state gives
the symbols that the parser can accept there. A completion lists them.
`Example_statesAt` of `grammars/json` lists what can come after
`{"a": 1, "b": `:

```go
states, err := parser.StatesAt(context.Background(), src, len(src), nil)
if err != nil {
	log.Fatal(err)
}
var tokens, nodes []string
for _, state := range states {
	it, ok := language.LookaheadIterator(state)
	if !ok {
		continue
	}
	for sym := range it.Symbols() {
		switch language.SymbolType(sym) {
		case transit.SymbolAnonymous:
			tokens = append(tokens, language.SymbolName(sym))
		case transit.SymbolRegular:
			nodes = append(nodes, language.SymbolName(sym))
		}
	}
}
```

It prints:

```text
tokens: [{ [ "]
nodes: [comment object array string number true false null]
```

In an injection, `inject.Layer.StatesAt` gives the parse states of one
layer. `Example_statesAt` of `grammars/postgres/postgres` lists the
keywords that can start a statement of PL/pgSQL in the body of a function.

## Sample programs

The module `github.com/xo/transit/_example` holds two programs that use
transit as rline and usql will (D53). Run them in the folder `_example`:

| Program | What it does |
| --- | --- |
| `go run ./highlight -dialect mysql -style onedark -colors 256` | It types a text of usql one key at a time, parses again after each key, and prints the text in the colors of a style |
| `go run ./complete -dialect postgres -text 'select * from '` | It lists the keywords and the kinds of node that can come at a cursor in a SQL statement |

The flag `-dialect` takes `athena`, `clickhouse`, `cql`, `duckdb`,
`generic`, `mysql`, `oracle`, `postgres`, `presto`, `sqlite3`,
`sqlserver` or `trino`.

## The command transit

The command `transit` highlights the syntax of a text in a terminal, as an
HTML page or as an SVG image, with the grammars of the repository and each
style of the package `styles`. Where xo wrote a small grammar for a language
that has a fixture grammar, such as `pythonlite` for Python, the command
uses the small grammar (D157). It is pure Go, and it is in the module
`github.com/xo/transit/cmd/transit` (D149). Each release from `v0.8.0` on
has an archive of the command for Linux, macOS and Windows, on amd64 and
arm64. From `v0.8.1` on, `go install` builds it too:

```sh
go install github.com/xo/transit/cmd/transit@latest
```

From `v0.13.0` on, Homebrew, apt and dnf install it too (D166). On macOS
and Linux, install it from the Homebrew tap of xo:

```sh
brew install xo/xo/transit
```

On Debian and Ubuntu, install `transit` from the apt repository at
`apt.xoxo.sh`, for amd64 and arm64. The package holds the static binary of
a release, so it depends on nothing:

```sh
sudo install -d -m 0755 /etc/apt/keyrings
sudo curl -fsSLo /etc/apt/keyrings/transit.gpg https://apt.xoxo.sh/transit.gpg
echo 'deb [signed-by=/etc/apt/keyrings/transit.gpg] https://apt.xoxo.sh stable main' \
  | sudo tee /etc/apt/sources.list.d/transit.list
sudo apt update
sudo apt install transit
```

On RHEL, Fedora and other systems that use dnf, install `transit` from the
RPM repository at `rpm.xoxo.sh`, for x86_64 and aarch64:

```sh
sudo curl -fsSLo /etc/yum.repos.d/transit.repo https://rpm.xoxo.sh/transit.repo
sudo dnf install transit
```

Both repositories sign with the key whose fingerprint is
`676217B50889051349CA59A528421EF60123BBBF`.

To build it from a clone of the repository, run `go build` in the folder
`cmd/transit`.

```sh
# highlight a file, with its language from its name
transit main.go
# another style, with line numbers and the background of the style
transit -s dracula -n -b main.go
# the standard input, with the name that gives its language
git show HEAD:main.go | transit --filename main.go
# an HTML page, and an SVG image
transit -f html query.sql > query.html
transit -f svg main.go > main.svg
# the code sample of a language, in one style or in each style
transit preview go
transit preview --all-styles python
transit preview -f svg --styles onedark,github --columns 2 go > go.svg
# the languages, also as JSON with their Go packages, and the styles
transit languages
transit languages --json
transit styles
```

The language comes from `--lang`, then from the name of the file, then from
a `#!` line. A template of a chart of Helm has a name such as
`deployment.yaml`, so use `--lang helm` for it. A text of a language that the
command does not have comes out as plain text. `--color` is `auto`, `always` or `never`, and with `auto` the
command writes colors only to a terminal, and not when `NO_COLOR` is set.
The default style is `onedark`, as in usql. `$TRANSIT_STYLE` gives the style
when `--style` does not, and `--style` also takes the path of a style file.

The file `config.yaml` in the folder `transit` of the config folder of the
user, such as `~/.config/transit/config.yaml`, gives the defaults of the
flags, as the config files of usql and hail do. Each key is the name of a
flag, and a key of a subcommand is under its name. The command line and
`$TRANSIT_STYLE` win over the file. The command reads `config.yml` when
`config.yaml` does not exist, and `--config FILE` or `$TRANSIT_CONFIG` names
another file:

```yaml
style: github
line-numbers: true
background: true
preview:
  styles: [onedark, github]
```

An SVG image draws a red line under a parse error. The package
`github.com/xo/transit/samples` holds the code sample of each language. The subcommand `generate` runs the
generator, as `tree-sitter generate` does (D41).

## Grammars

The Go backend writes a package for each grammar that the maintainers choose.
The set of 185 grammars is in [docs/CANDIDATES.md](docs/CANDIDATES.md), and
[docs/GRAMMAR.md](docs/GRAMMAR.md) says how a grammar is added. These are the
packages, one for each fixture grammar:

| Package | Upstream repository | Tag |
| --- | --- | --- |
| `github.com/xo/transit/grammars/bash` | [tree-sitter/tree-sitter-bash](https://github.com/tree-sitter/tree-sitter-bash) | `v0.25.0` |
| `github.com/xo/transit/grammars/c` | [tree-sitter/tree-sitter-c](https://github.com/tree-sitter/tree-sitter-c) | `v0.24.2` |
| `github.com/xo/transit/grammars/cpp` | [tree-sitter/tree-sitter-cpp](https://github.com/tree-sitter/tree-sitter-cpp) | `v0.23.4` |
| `github.com/xo/transit/grammars/embeddedtemplate` | [tree-sitter/tree-sitter-embedded-template](https://github.com/tree-sitter/tree-sitter-embedded-template) | `v0.25.0` |
| `github.com/xo/transit/grammars/go` | [tree-sitter/tree-sitter-go](https://github.com/tree-sitter/tree-sitter-go) | `v0.25.0` |
| `github.com/xo/transit/grammars/html` | [tree-sitter/tree-sitter-html](https://github.com/tree-sitter/tree-sitter-html) | `v0.23.2` |
| `github.com/xo/transit/grammars/java` | [tree-sitter/tree-sitter-java](https://github.com/tree-sitter/tree-sitter-java) | `v0.23.5` |
| `github.com/xo/transit/grammars/javascript` | [tree-sitter/tree-sitter-javascript](https://github.com/tree-sitter/tree-sitter-javascript) | `v0.25.0` |
| `github.com/xo/transit/grammars/jsdoc` | [tree-sitter/tree-sitter-jsdoc](https://github.com/tree-sitter/tree-sitter-jsdoc) | `v0.23.2` |
| `github.com/xo/transit/grammars/json` | [tree-sitter/tree-sitter-json](https://github.com/tree-sitter/tree-sitter-json) | `v0.24.8` |
| `github.com/xo/transit/grammars/php/php` | [tree-sitter/tree-sitter-php](https://github.com/tree-sitter/tree-sitter-php) | `v0.24.2` |
| `github.com/xo/transit/grammars/php/phponly` | [tree-sitter/tree-sitter-php](https://github.com/tree-sitter/tree-sitter-php) | `v0.24.2` |
| `github.com/xo/transit/grammars/python` | [tree-sitter/tree-sitter-python](https://github.com/tree-sitter/tree-sitter-python) | `v0.23.6` |
| `github.com/xo/transit/grammars/ruby` | [tree-sitter/tree-sitter-ruby](https://github.com/tree-sitter/tree-sitter-ruby) | `v0.23.1` |
| `github.com/xo/transit/grammars/rust` | [tree-sitter/tree-sitter-rust](https://github.com/tree-sitter/tree-sitter-rust) | `v0.24.0` |
| `github.com/xo/transit/grammars/typescript/tsx` | [tree-sitter/tree-sitter-typescript](https://github.com/tree-sitter/tree-sitter-typescript) | `v0.23.2` |
| `github.com/xo/transit/grammars/typescript/typescript` | [tree-sitter/tree-sitter-typescript](https://github.com/tree-sitter/tree-sitter-typescript) | `v0.23.2` |

These packages hold the grammars of the languages of dbmeta that are not SQL
(D21, D23):

| Package | Grammar | Upstream repository | Tag |
| --- | --- | --- | --- |
| `github.com/xo/transit/grammars/sparql` | `sparql` | [GordianDziwis/tree-sitter-sparql](https://github.com/GordianDziwis/tree-sitter-sparql) | `0.1.0` |
| `github.com/xo/transit/grammars/graphql` | `graphql` | [bkegley/tree-sitter-graphql](https://github.com/bkegley/tree-sitter-graphql) | the branch `master` at `5e66e96` |

xo writes some grammars in this repository (D42, D104). The package
`github.com/xo/transit/grammars/usql` holds the grammar `usql` of the input
of usql: SQL statements, meta commands such as `\d` and variables such as
`:name` (D13). It is one language for every SQL dialect (D108). `Language`
gives the language with dollar quotes, block comments, dash comments and
backslash escapes. `LanguageFor` gives the language with the options of a
dialect, with the same tables:

```go
lang := usql.LanguageFor(usql.Options{BlockComments: true, HashComments: true, Backticks: true, DashComments: true, BackslashEscapes: true})
```

The fields of `usql.Options` are the flags of the type `Syntax` of dbmeta:
`DollarQuotes`, `BlockComments`, `SlashComments`, `HashComments`,
`Backticks`, `DashComments`, `Brackets` and `BackslashEscapes`. dbmeta
holds the value of each flag for each dialect. With `DashComments`, `--`
starts a comment. Without it, `--` is text, as in the relationship
`(a)--(b)` of Cypher (D139). With `Brackets`, a name in square brackets,
such as `[a b]` of SQL Server and SQLite, is a quoted identifier. Without
it, `[` is text, as in `a[1]` of PostgreSQL (D140). With
`BackslashEscapes`, a backslash escapes the next character in a string in
single quotes and in a name in double quotes, as in MySQL. Without it, a
backslash in such a string or name is text, as in `'C:\data\'`, and only
a doubled quote escapes a quote. A string of the
form `E'...'` of PostgreSQL keeps the backslash escapes (D142). Four more
fields are not flags of dbmeta. With `NestedComments`, a block comment can
hold another one, as in PostgreSQL. Without it, a block comment ends at the
first `*/`, as in SQLite (D170). `BeginEndBlocks` and `AnonymousBlocks` are
described below. `Batches` keeps a batch of CQL,
from `BEGIN BATCH` to `APPLY BATCH`, in one statement. It is off by
default.

The package `github.com/xo/transit/grammars/mysql` holds the grammar
`mysql`, which xo writes from the reference manual of MySQL 8.4 (D42, D106).
It covers the SQL that MySQL 8.4 and MariaDB share, with backticks, `#` and
`-- ` comments, version comments such as `/*!40101 ... */`, the variables
`@name` and `@@session.name`, and stored programs with `BEGIN ... END`
bodies. It does not read the `DELIMITER` command of the mysql client. The
usql grammar ends a statement at each `;`, so by default it splits such a
body into several statements, and the MySQL grammar finds an error in each
part. The option `BeginEndBlocks` of `usql.Options` keeps the body in one
statement (D112). It is off by default. One identifier token covers each
keyword that MySQL does not reserve, and the reserved words of MySQL 8.4
are not identifiers, so the package adds about 1 MB to a binary (D123).

The package `github.com/xo/transit/grammars/sqlserver` holds the grammar
`sqlserver`, which xo writes from the Transact-SQL reference of SQL Server
2025 (D124). It covers the lexical structure, with bracketed identifiers,
variables such as `@name` and `@@ROWCOUNT`, temporary tables such as `#t`,
binary and money constants and comments that nest. It covers the
expressions, the types, the function calls with `OVER` and `WITHIN GROUP`,
and the full `SELECT`, with `TOP`, `INTO`, `APPLY`, `PIVOT`, the table
hints, `FOR SYSTEM_TIME`, the rowset functions such as `OPENJSON`, `FOR
XML`, `FOR JSON` and `OPTION`. It also covers `INSERT`, `UPDATE`, `DELETE`
and `MERGE` with `OUTPUT`, `BULK INSERT`, `TRUNCATE TABLE`, the statements
of transactions, `SET`, `USE`, `EXECUTE`, `PRINT`, `RAISERROR`, `THROW`,
the control-of-flow language, such as `IF`, `WHILE`, `BEGIN ... END` and
`TRY ... CATCH`, `DECLARE` and the statements of cursors. It covers the
statements that define objects: `CREATE`, `ALTER` and `DROP` of tables,
with temporal, ledger, graph and memory-optimized tables, of each kind of
index, of views, schemas, synonyms, types, statistics, databases, logins,
users, roles and the other objects of the reference, and `GRANT`, `DENY`,
`REVOKE` and `UPDATE STATISTICS`. It reads `CREATE` and `ALTER` of
procedures, functions and triggers, with their parameters and options, the
natively compiled modules with `BEGIN ATOMIC`, and the modules of an
assembly. It reads `ENABLE TRIGGER`, the statements of Service Broker, such
as `SEND`, `RECEIVE` and `WAITFOR (RECEIVE ...)`, `BACKUP`, `RESTORE`,
`DBCC`, `KILL`, `CHECKPOINT` and the other statements of the reference. A
statement does not need a semicolon at its end. A line with only `GO` and
an optional count ends a batch, as in sqlcmd. The body of a procedure or a
trigger runs to the end of its batch. The package adds about 1.5 MB to a
binary. The grammar of `Crary-Systems/tree-sitter-tsql` stays in the
golden set, but it has no Go package.

The package `github.com/xo/transit/grammars/sqlite3` holds the grammar
`sqlite3`, which xo writes from the SQL reference of SQLite (D126). It
covers the lexical structure, with the names in double quotes, in brackets
and in backquotes, the BLOB literals such as `X'0A'`, the numbers with `_`
between their digits, the parameters `?NNN`, `:name`, `@name` and `$name`,
and the comments. It covers the expressions with the precedence of the
reference, with `->` and `->>`, `IS DISTINCT FROM`, `GLOB`, `REGEXP`,
`MATCH`, `CAST` and `RAISE`, the function calls with `FILTER`, `OVER` and
`ORDER BY` in their arguments, and the full `SELECT`, with `WITH`, the
joins, the table-valued functions, `INDEXED BY`, `VALUES`, `WINDOW` and the
compound operators. It covers each other statement of the reference:
`INSERT` and `REPLACE` with the upsert, `UPDATE` with `FROM`, `DELETE`,
`RETURNING`, `CREATE TABLE` with each constraint, the generated columns,
`WITHOUT ROWID` and `STRICT`, `CREATE VIRTUAL TABLE` with the arguments of
a module, `ALTER TABLE`, `CREATE INDEX`, `CREATE VIEW`, `CREATE TRIGGER`,
`DROP`, `ATTACH`, `DETACH`, `PRAGMA`, the statements of transactions and
savepoints, `ANALYZE`, `REINDEX`, `VACUUM` and `EXPLAIN`. SQLite reserves
few of its keywords, so one identifier token covers each keyword that
SQLite does not reserve. The grammar has no external scanner. The package
adds about 0.6 MB to a binary.

The package `github.com/xo/transit/grammars/duckdb` holds the grammar
`duckdb`, which xo writes from the SQL documentation of DuckDB 2.0 (D126).
It covers the lexical structure, with the names in double quotes and in
backquotes, the strings with `E` before them, the dollar-quoted strings,
the bit strings such as `B'0101'` and the hex strings such as `X'CAFE'`,
the numbers with `_` between their digits, the parameters `?`, `$1` and
`$name`, and the comments, which nest. It covers the expressions with the
precedence of DuckDB, with `::` and `TRY_CAST`, the lists, the structs and
the maps, the subscripts and the slices, the lambdas in both forms, the
list comprehensions, the calls of a function after a dot, `COLUMNS` and
`*COLUMNS`, the star with `EXCLUDE`, `REPLACE` and `RENAME`, the named
arguments, `FILTER`, `WITHIN GROUP`, `IGNORE NULLS` and the window
functions. It covers the types, and the full query: `WITH` with
`RECURSIVE` and `USING KEY`, `SELECT` with `DISTINCT ON`, a query that
starts with `FROM`, each kind of join with `ASOF`, `POSITIONAL`, `SEMI`,
`ANTI` and `NEAREST`, the table functions, a file as a table, `PIVOT` and
`UNPIVOT` in both forms, the samples, `GROUP BY ALL`, `QUALIFY`, the set
operations with `BY NAME`, `ORDER BY ALL` and `LIMIT` with a percent. It
covers the statements that change rows: `INSERT` with `OR REPLACE`, `BY
NAME`, `ON CONFLICT` and `RETURNING`, `UPDATE`, `DELETE`, `TRUNCATE` and
`MERGE INTO`. It covers the statements that change the schema: `CREATE
TABLE` with its constraints and its generated columns, `ALTER TABLE`, the
views, the indexes, the sequences, the schemas, the types, the macros, the
secrets, the triggers and `DROP`. It covers each other statement of the
documentation: `COPY`, `EXPORT DATABASE`, `IMPORT DATABASE`, `ATTACH`,
`DETACH`, `USE`, `CONNECT`, `CHECKPOINT`, `VACUUM`, `ANALYZE`, `INSTALL`,
`LOAD`, `UPDATE EXTENSIONS`, the extension repositories, `SET`, `RESET`,
`PRAGMA`, `DESCRIBE`, `SUMMARIZE`, `SHOW`, `EXPLAIN`, the prepared
statements, `CALL`, the statements of transactions and `COMMENT ON`. It
does not read the statements of the extension DuckPGQ, such as `CREATE
PROPERTY GRAPH`. The external scanner reads the comments and the
dollar-quoted strings. The package adds about 1.3 MB to a binary.

The package `github.com/xo/transit/grammars/clickhouse` holds the grammar
`clickhouse`, which xo writes from the SQL reference of ClickHouse (D127).
It covers the lexical structure, with the names in backquotes and in
double quotes, the strings with backslash escapes, the heredoc strings
such as `$doc$text$doc$`, the numbers in each form with `0x`, `0b`, `inf`
and `nan`, the query parameters such as `{id:UInt32}`, and the comments
with `--`, `//`, `#` and `/* */`, which nest. It covers the expressions
with the precedence of ClickHouse, with the ternary operator `?:`, the
lambdas, `::` and `CAST`, `AT TIME ZONE` and `AT LOCAL`, the arrays, the
tuples and the maps, the elements of a tuple such as `t.1`, the paths of a
JSON column, an alias
with `AS` in any expression, `GLOBAL IN`, the parametric aggregate
functions such as `quantile(0.9)(x)`, `FILTER`, the window functions,
`COLUMNS` and the star with `EXCEPT`, `REPLACE` and `APPLY`. It covers the
types, such as `Nullable`, `LowCardinality`, `Tuple` with names, `Map`,
`Nested`, `Enum8` with its values, `DateTime64` with a time zone,
`AggregateFunction`, `JSON`, `Variant` and `Dynamic`. It covers the full
query: `WITH` with expressions and subqueries, `SELECT` with `DISTINCT
ON` and `TOP`, a query that starts with `FROM`, `FINAL`, `SAMPLE`, `ARRAY
JOIN`, each kind of join with `GLOBAL`, `ANY`, `ASOF`, `SEMI`, `ANTI` and
`PASTE`, the table functions, `PREWHERE`, `GROUP BY` with `WITH ROLLUP`,
`WITH CUBE` and `WITH TOTALS`, `QUALIFY`, `ORDER BY` with `WITH FILL` and
`INTERPOLATE`, `LIMIT BY`, `LIMIT` with `WITH TIES`, the set operations,
`SETTINGS`, `INTO OUTFILE` and `FORMAT`. It covers `EXPLAIN` of a query.
It covers `INSERT` with `VALUES`, a query, `FROM INFILE`, a table function
and the data of a format after `FORMAT`, and `DELETE`, `UPDATE` and
`TRUNCATE`. It covers `CREATE DATABASE`, `CREATE TABLE` with its columns,
indexes, projections, constraints, engine, keys, `TTL` and `AS`, `CREATE
VIEW`, `MATERIALIZED VIEW` with `REFRESH`, `LIVE VIEW` and `WINDOW VIEW`,
`CREATE DICTIONARY`, `CREATE FUNCTION`, `CREATE NAMED COLLECTION`, `CREATE
INDEX` with `ASC` and `DESC`, and each action of `ALTER TABLE`. It covers
`DROP`, `DETACH`, `ATTACH`, `UNDROP`, `RENAME`, `EXCHANGE` and `OPTIMIZE`.
It covers each form of `SHOW`, `DESCRIBE`, `EXISTS`, `CHECK`, `KILL`, each
command of `SYSTEM`, `SET`, `SET ROLE` and `USE`. It covers `GRANT`,
`REVOKE`, and `CREATE` and `ALTER` of the users, the roles, the policies,
the quotas and the settings profiles. It covers `MOVE`, `WATCH`, `BACKUP`,
`RESTORE`, `EXECUTE AS`, the statements of transactions, the workloads,
the resources, the handlers, the tokens, `EXPLAIN` of each statement, and
`PARALLEL WITH`. The external scanner reads the comments, the heredoc
strings and the data of `INSERT` after `FORMAT`. The package adds about
1.9 MB to a binary.

The package `github.com/xo/transit/grammars/trino` holds the grammar
`trino`, which xo writes from the SQL documentation of Trino (D127). It
also serves the SQL of Presto and of Athena. It covers the lexical
structure, with the names in double quotes, the strings with doubled
quotes, the Unicode strings such as `U&'caf\00E9'`, the binary strings
such as `X'CAFE'`, the numbers with `_` and in hexadecimal, octal and
binary form, the parameter `?`, and the comments with `--` and `/* */`. It
covers the expressions with the precedence of Trino, with `CAST` and
`TRY_CAST`, `AT TIME ZONE` and `AT LOCAL`, `||`, `LIKE` with `ESCAPE`, `IS
DISTINCT FROM`, the quantified comparisons, `EXISTS`, `UNIQUE` and
`MATCH`, `CASE` with the predicates of its simple form, the lambdas, the
arrays, `ROW`, the subscripts, the fields of a row, the methods of a value
such as `'abc'.length()`, the functions of a type such as
`varchar::chr(65)`, the typed literals, the intervals, the values such as
`CURRENT_DATE`, the functions of JSON, `LISTAGG`, `FILTER`, the window
functions with their frames, and the special forms such as `EXTRACT`,
`TRIM` and `SUBSTRING`. It covers the types, such as `DECIMAL(10, 2)`,
`ROW` with names, `MAP`, `TIMESTAMP(6) WITH TIME ZONE` and `INTERVAL DAY
TO SECOND`. It covers the full query: `WITH` with `RECURSIVE`, `WITH
SESSION` and `WITH FUNCTION` with the body of a SQL routine, each kind of
join, `LATERAL`, `UNNEST`, the table functions with `DESCRIPTOR`,
`TABLESAMPLE`, `MATCH_RECOGNIZE`, `PIVOT`, `JSON_TABLE`, `NEAREST`, `GROUP
BY` with `AUTO`, `ROLLUP`, `CUBE` and `GROUPING SETS`, `WINDOW`, the set
operations with `CORRESPONDING`, `ORDER BY`, `OFFSET`, `LIMIT` and `FETCH`
with `WITH TIES`. It covers `INSERT`, `UPDATE`, `DELETE` and `MERGE`, with
the branches of a table after `@`, and `TRUNCATE`. It covers `CREATE`,
`ALTER` and `DROP` of the tables, the views, the materialized views, the
schemas, the catalogs, the roles, the branches and the functions, with
the properties after `WITH`, `CREATE TABLE AS` with `WITH NO DATA`, and
each action of `ALTER TABLE`, with `EXECUTE`, and `ALTER ... SET
AUTHORIZATION` of each kind of object. It covers `COMMENT ON`, `REFRESH
MATERIALIZED VIEW`, `ANALYZE`, `GRANT`, `REVOKE` and `DENY` on each kind of
object, each form of `SET` and `RESET`, `USE`, `PREPARE`, `EXECUTE` with `IMMEDIATE`,
`DEALLOCATE PREPARE`, `DESCRIBE`, each form of `SHOW`, `EXPLAIN` and
`EXPLAIN ANALYZE` with their options, `CALL`, and the statements of
transactions. The grammar needs no external scanner. The package adds
about 1.0 MB to a binary.

The package `github.com/xo/transit/grammars/sql` holds the grammar `sql`,
the generic SQL grammar, which xo writes for the dialects that have no
grammar of their own (D143). It replaces the grammar of
`DerekStride/tree-sitter-sql`, and its package has the same functions. It
reads the SQL that most dialects share, and the forms that several of them
add, from the SQL documentation of Snowflake, BigQuery and Databricks. It
is lenient, because it serves highlighting, so a form of one dialect can
parse as a generic form. It covers the comments with `--`, `//`, `#` and
`/* */`, the strings with doubled quotes and backslash escapes, the strings
in three quotes, the raw strings, the bytes and the strings in `$$`, the
names in double quotes and in backticks, and the parameters `?`, `:name`,
`@name`, `$1` and `${name}`. It covers the expressions, with `CAST`,
`TRY_CAST`, `SAFE_CAST` and `::`, `LIKE`, `ILIKE`, `RLIKE` and `REGEXP`
with `ANY` and `ALL`, `IS DISTINCT FROM`, the function calls with
`DISTINCT`, `FILTER`, `WITHIN GROUP`, `IGNORE NULLS` and `OVER`, the window
frames, the named arguments, the lambdas, the arrays, the `STRUCT` values,
the object constants, the access to a field with `:` and `.`, the
subscripts, the intervals, `DIV`, the expression `WITH` of BigQuery, and
`WHERE` and `HAVING MAX` in the arguments of an aggregate. A string in
double quotes after a type, as in `DATE "2024-01-01"`, is a constant of
BigQuery where no alias can come. It covers the full query: `WITH` with
`RECURSIVE`, `SELECT` with `DISTINCT`, `TOP` and `AS STRUCT`, the star with
`EXCEPT`, `EXCLUDE`, `REPLACE`, `RENAME` and `ILIKE`, each kind of join with
`LATERAL`, `APPLY`, `ASOF` and `MATCH_CONDITION`, `UNNEST`, the table
functions, the stages of Snowflake, `VALUES` in `FROM`, the time travel of
each of the three dialects, `PIVOT`, `UNPIVOT`, `TABLESAMPLE`, `SAMPLE`,
`LATERAL VIEW`, `GROUP BY` with `ALL`, `ROLLUP`, `CUBE` and `GROUPING
SETS`, `HAVING`, `WINDOW`, `QUALIFY`, `ORDER BY`, `LIMIT`, `OFFSET`,
`FETCH`, `SORT BY`, `FOR UPDATE`, `START WITH` and `CONNECT BY`,
`MATCH_RECOGNIZE`, the outer join with `(+)`, the version of a table
after `@`, the pipe syntax with `|>` and the set operations with `MINUS`,
`BY NAME` and `CORRESPONDING`. It
covers `INSERT` with `OVERWRITE`, `PARTITION`, `REPLACE WHERE` and the
multi-table form and `OVERWRITE DIRECTORY`, `UPDATE`, `DELETE`, `MERGE`,
`TRUNCATE` and `COPY INTO`.
It covers `CREATE`, `ALTER` and `DROP` of the tables, the views, the
materialized views, the indexes, the functions and the procedures, with
`OR REPLACE`, `IF NOT EXISTS`, `TEMPORARY`, `TRANSIENT`, `CLONE`, the types
`ARRAY<T>`, `STRUCT<...>` and `MAP<K, V>` and the constraints. The CREATE,
ALTER and DROP of any other object, such as a schema, a sequence or a
stage, and the options of each object, are lists of options. It covers
`COMMENT ON`, `USE`, `SET`, `UNSET`, `SHOW`, `DESCRIBE`, `EXPLAIN`,
`GRANT`, `REVOKE`, `CALL`, `EXECUTE IMMEDIATE`, the statements of
transactions, `PUT`, `GET`, `UNDROP`, `EXPORT DATA`, `LOAD DATA`,
`ASSERT`, `OPTIMIZE` and `VACUUM`. It covers the scripting of the three
dialects: the blocks with `DECLARE` and `EXCEPTION`, `IF`, `CASE`,
`LOOP`, `WHILE`, `REPEAT`, `FOR`, the cursors and the handlers, also as
the body of a procedure. The grammar needs no external scanner, so a
comment does not nest. The package adds about 1.3 MB to a binary, where
the package of the grammar of `DerekStride/tree-sitter-sql` added about
3.0 MB.

The package `github.com/xo/transit/grammars/postgres/postgres` holds the
grammar `postgres`, which xo writes from the reference manual of
PostgreSQL 19 (D122). It covers the lexical structure, the expressions, the
types, the function calls and the full `SELECT`, with `WITH`, `VALUES` and
`TABLE`. It also covers `INSERT`, `UPDATE`, `DELETE`, `MERGE`, `COPY`, the
statements of transactions, of prepared statements and of cursors, and the
utility statements, such as `EXPLAIN`, `SET` and `VACUUM`. It covers each
statement that defines objects, such as `CREATE TABLE`, `CREATE FUNCTION`,
`CREATE TRIGGER`, `CREATE ROLE`, `GRANT` and `CREATE PUBLICATION`, and each
other command of the manual. `docs/BACKLOG.md` lists the forms that it
leaves out. The variables of psql are part of the usql grammar, which gives
this grammar a placeholder of the same length in place of each variable
(D101).

The package `github.com/xo/transit/grammars/postgres/plpgsql` of the same
module holds the grammar `plpgsql`, which xo writes from the chapter on
PL/pgSQL of the same manual (D122). It reads the statements of PL/pgSQL in
the body of a function or of a `DO` block. Each expression and each SQL
statement in the body is one node, `sql_expression` or `sql_statement`, and
the injection query of `plpgsql` gives its text to the grammar `postgres`.
The body of a function or of a `DO` block in dollar quotes is the node
`function_body` of `postgres`, and the injection query of `postgres` gives
it to `plpgsql` or to `postgres`, as the `LANGUAGE` of the statement says.

xo writes five small grammars for the languages of usql that have no large
grammar in this repository (D155). Each is written from the documentation
of its language. A small grammar reads no statement word by word. It reads
the tokens of the language, its keywords, names, literals, operators,
comments and strings, and it finds function calls and groups in
parentheses, brackets and braces. A statement ends at a `;`. So a text
that is not valid in the language still gets its colors, and the package
adds about 70 KB to a binary, beside the runtime. A module that holds the
language of one dialect has the name of the dialect, so the package name
can differ from the grammar name (D107):

| Package | Grammar | Language | Replaces |
| --- | --- | --- | --- |
| `github.com/xo/transit/grammars/cql` | `cql` | the CQL of Apache Cassandra | [shotover/tree-sitter-cql](https://github.com/shotover/tree-sitter-cql) |
| `github.com/xo/transit/grammars/neo4j` | `cypher` | Cypher of Neo4j | [taekwombo/tree-sitter-cypher](https://github.com/taekwombo/tree-sitter-cypher) |
| `github.com/xo/transit/grammars/oracle` | `oracle` | the SQL and the PL/SQL of Oracle Database 23ai | the large grammar `oracle` of D124 |
| `github.com/xo/transit/grammars/surrealdb` | `surrealql` | SurrealQL | [surrealdb/surrealql-tree-sitter](https://github.com/surrealdb/surrealql-tree-sitter) |
| `github.com/xo/transit/grammars/ydb` | `yql` | the YQL of YDB | [udovin/tree-sitter-yql](https://github.com/udovin/tree-sitter-yql) |

The grammar `oracle` reads SQL and PL/SQL in one grammar, because Oracle
does not put PL/SQL in a quoted string. Its injection query gives the
string after `EXECUTE IMMEDIATE` to the grammar `oracle` (D153). The
grammars of the four other repositories, and the grammar of
`andreasmaierde/tree-sitter-plsql`, stay in the golden set, but they have
no Go package.

### The small grammars for the code blocks of Markdown

xo writes a small grammar for each language that a code block of Markdown
is likely to hold (D145). A small grammar is lenient, as the small grammars
above are, and its `parser.go` is at most 1 MB (D147). A small grammar for a
language that has a fixture grammar has the name of the fixture and the
suffix `lite`. The fixture stays, because the tests of phase 3 compare it
with the C runtime (D157). These are the grammars of tier 1 of the list in
[docs/BACKLOG.md](docs/BACKLOG.md):

| Package | Language | `parser.go` |
| --- | --- | --- |
| `github.com/xo/transit/grammars/shell` | Shell | 84 KB |
| `github.com/xo/transit/grammars/shellsession` | a shell session, with prompts and output | 7 KB |
| `github.com/xo/transit/grammars/jsonlite` | JSON, JSON with comments, JSON Lines and JSON5 | 12 KB |
| `github.com/xo/transit/grammars/yaml` | YAML | 40 KB |
| `github.com/xo/transit/grammars/javascriptlite` | JavaScript and JSX | 44 KB |
| `github.com/xo/transit/grammars/pythonlite` | Python | 42 KB |
| `github.com/xo/transit/grammars/typescriptlite` | TypeScript and TSX | 44 KB |
| `github.com/xo/transit/grammars/htmllite` | HTML | 16 KB |
| `github.com/xo/transit/grammars/css` | CSS | 26 KB |
| `github.com/xo/transit/grammars/markdown` | Markdown | 59 KB |
| `github.com/xo/transit/grammars/dockerfile` | Dockerfile | 25 KB |
| `github.com/xo/transit/grammars/golite` | Go | 21 KB |
| `github.com/xo/transit/grammars/diff` | Diff | 18 KB |
| `github.com/xo/transit/grammars/toml` | TOML | 17 KB |
| `github.com/xo/transit/grammars/xml` | XML and SVG | 23 KB |

These are the grammars of tier 2 (D158):

| Package | Language | `parser.go` |
| --- | --- | --- |
| `github.com/xo/transit/grammars/rustlite` | Rust | 28 KB |
| `github.com/xo/transit/grammars/javalite` | Java | 33 KB |
| `github.com/xo/transit/grammars/csharp` | C# | 64 KB |
| `github.com/xo/transit/grammars/cpplite` | C++ | 56 KB |
| `github.com/xo/transit/grammars/clite` | C | 38 KB |
| `github.com/xo/transit/grammars/phplite` | PHP, with the HTML around it | 52 KB |
| `github.com/xo/transit/grammars/rubylite` | Ruby | 95 KB |
| `github.com/xo/transit/grammars/powershell` | PowerShell | 40 KB |
| `github.com/xo/transit/grammars/makefile` | Makefile | 54 KB |
| `github.com/xo/transit/grammars/ini` | INI | 7 KB |
| `github.com/xo/transit/grammars/kotlin` | Kotlin | 29 KB |
| `github.com/xo/transit/grammars/swift` | Swift | 34 KB |
| `github.com/xo/transit/grammars/hcl` | HCL and Terraform | 36 KB |
| `github.com/xo/transit/grammars/graphqllite` | GraphQL | 18 KB |
| `github.com/xo/transit/grammars/nginx` | the configuration of Nginx | 14 KB |
| `github.com/xo/transit/grammars/protobuf` | Protocol Buffers | 20 KB |
| `github.com/xo/transit/grammars/lua` | Lua | 24 KB |
| `github.com/xo/transit/grammars/batchfile` | the batch files of Windows | 55 KB |
| `github.com/xo/transit/grammars/dotenv` | `.env` files | 9 KB |
| `github.com/xo/transit/grammars/gitconfig` | the configuration of Git | 12 KB |
| `github.com/xo/transit/grammars/gitignore` | `.gitignore` files | 7 KB |

These are the grammars of tier 3 (D159):

| Package | Language | `parser.go` |
| --- | --- | --- |
| `github.com/xo/transit/grammars/dart` | Dart | 44 KB |
| `github.com/xo/transit/grammars/r` | R | 24 KB |
| `github.com/xo/transit/grammars/scala` | Scala | 38 KB |
| `github.com/xo/transit/grammars/cmake` | CMake | 21 KB |
| `github.com/xo/transit/grammars/mermaid` | Mermaid | 36 KB |
| `github.com/xo/transit/grammars/tex` | TeX and LaTeX | 49 KB |
| `github.com/xo/transit/grammars/perl` | Perl | 154 KB |
| `github.com/xo/transit/grammars/elixir` | Elixir | 40 KB |
| `github.com/xo/transit/grammars/groovy` | Groovy and Gradle | 43 KB |
| `github.com/xo/transit/grammars/http` | HTTP requests and responses | 25 KB |
| `github.com/xo/transit/grammars/regex` | regular expressions | 19 KB |
| `github.com/xo/transit/grammars/csv` | CSV and TSV | 8 KB |
| `github.com/xo/transit/grammars/scss` | SCSS | 31 KB |
| `github.com/xo/transit/grammars/less` | Less | 41 KB |
| `github.com/xo/transit/grammars/vue` | Vue, with its scripts and styles | 23 KB |
| `github.com/xo/transit/grammars/svelte` | Svelte, with its scripts and styles | 27 KB |
| `github.com/xo/transit/grammars/solidity` | Solidity | 38 KB |
| `github.com/xo/transit/grammars/haskell` | Haskell | 26 KB |
| `github.com/xo/transit/grammars/dot` | Graphviz (DOT) | 15 KB |
| `github.com/xo/transit/grammars/objc` | Objective-C | 43 KB |
| `github.com/xo/transit/grammars/zig` | Zig | 28 KB |
| `github.com/xo/transit/grammars/nix` | Nix | 22 KB |
| `github.com/xo/transit/grammars/ocaml` | OCaml | 33 KB |
| `github.com/xo/transit/grammars/erlang` | Erlang | 32 KB |
| `github.com/xo/transit/grammars/fsharp` | F# | 53 KB |
| `github.com/xo/transit/grammars/clojure` | Clojure and edn | 37 KB |
| `github.com/xo/transit/grammars/julia` | Julia | 34 KB |
| `github.com/xo/transit/grammars/asm` | assembly | 16 KB |

These are the grammars of the first batch of tier 4 (D167):

| Package | Language | `parser.go` |
| --- | --- | --- |
| `github.com/xo/transit/grammars/coffeescript` | CoffeeScript | 43 KB |
| `github.com/xo/transit/grammars/crystal` | Crystal | 56 KB |
| `github.com/xo/transit/grammars/nim` | Nim | 31 KB |
| `github.com/xo/transit/grammars/d` | D | 42 KB |
| `github.com/xo/transit/grammars/gleam` | Gleam | 20 KB |
| `github.com/xo/transit/grammars/vbnet` | Visual Basic .NET | 67 KB |
| `github.com/xo/transit/grammars/vba` | VBA | 42 KB |
| `github.com/xo/transit/grammars/pascal` | Pascal and Delphi | 36 KB |
| `github.com/xo/transit/grammars/fortran` | Fortran, in the fixed form and the free form | 51 KB |
| `github.com/xo/transit/grammars/matlab` | MATLAB and Octave | 26 KB |
| `github.com/xo/transit/grammars/scheme` | Scheme and Racket | 34 KB |
| `github.com/xo/transit/grammars/commonlisp` | Common Lisp | 65 KB |
| `github.com/xo/transit/grammars/elisp` | Emacs Lisp | 40 KB |
| `github.com/xo/transit/grammars/prolog` | Prolog | 16 KB |
| `github.com/xo/transit/grammars/raku` | Raku | 56 KB |
| `github.com/xo/transit/grammars/vimscript` | Vim script | 20 KB |
| `github.com/xo/transit/grammars/fish` | fish | 19 KB |
| `github.com/xo/transit/grammars/nushell` | Nushell | 20 KB |
| `github.com/xo/transit/grammars/awk` | Awk | 19 KB |
| `github.com/xo/transit/grammars/tcl` | Tcl | 16 KB |
| `github.com/xo/transit/grammars/glsl` | GLSL | 33 KB |
| `github.com/xo/transit/grammars/verilog` | Verilog and SystemVerilog | 75 KB |
| `github.com/xo/transit/grammars/vhdl` | VHDL | 41 KB |
| `github.com/xo/transit/grammars/thrift` | Thrift | 20 KB |
| `github.com/xo/transit/grammars/prisma` | Prisma | 17 KB |
| `github.com/xo/transit/grammars/jinja` | Jinja, with the HTML around it | 30 KB |
| `github.com/xo/transit/grammars/handlebars` | Handlebars, with the HTML around it | 19 KB |
| `github.com/xo/transit/grammars/liquid` | Liquid, with the HTML around it | 20 KB |
| `github.com/xo/transit/grammars/twig` | Twig, with the HTML around it | 35 KB |
| `github.com/xo/transit/grammars/sass` | Sass | 31 KB |
| `github.com/xo/transit/grammars/gherkin` | Gherkin | 25 KB |
| `github.com/xo/transit/grammars/jsonnet` | Jsonnet | 21 KB |
| `github.com/xo/transit/grammars/starlark` | Starlark and Bazel | 31 KB |
| `github.com/xo/transit/grammars/rst` | reStructuredText | 36 KB |
| `github.com/xo/transit/grammars/elm` | Elm | 22 KB |

These are the grammars of the second batch of tier 4 (D169):

| Package | Language | `parser.go` |
| --- | --- | --- |
| `github.com/xo/transit/grammars/pug` | Pug | 48 KB |
| `github.com/xo/transit/grammars/haml` | Haml | 30 KB |
| `github.com/xo/transit/grammars/slim` | Slim | 40 KB |
| `github.com/xo/transit/grammars/blade` | Blade, with the HTML around it | 45 KB |
| `github.com/xo/transit/grammars/astro` | Astro | 27 KB |
| `github.com/xo/transit/grammars/mdx` | MDX | 74 KB |
| `github.com/xo/transit/grammars/mustache` | Mustache, with the HTML around it | 13 KB |
| `github.com/xo/transit/grammars/smarty` | Smarty, with the HTML around it | 22 KB |
| `github.com/xo/transit/grammars/razor` | Razor, with the HTML around it | 145 KB |
| `github.com/xo/transit/grammars/stylus` | Stylus | 76 KB |
| `github.com/xo/transit/grammars/wgsl` | WGSL | 23 KB |
| `github.com/xo/transit/grammars/hlsl` | HLSL | 45 KB |
| `github.com/xo/transit/grammars/metal` | the Metal Shading Language | 43 KB |
| `github.com/xo/transit/grammars/cuda` | CUDA | 66 KB |
| `github.com/xo/transit/grammars/webassembly` | WebAssembly, in the text format | 32 KB |
| `github.com/xo/transit/grammars/bicep` | Bicep | 36 KB |
| `github.com/xo/transit/grammars/cue` | CUE | 52 KB |
| `github.com/xo/transit/grammars/kdl` | KDL | 20 KB |
| `github.com/xo/transit/grammars/just` | the files of just | 56 KB |
| `github.com/xo/transit/grammars/meson` | the build files of Meson | 20 KB |
| `github.com/xo/transit/grammars/puppet` | Puppet | 47 KB |
| `github.com/xo/transit/grammars/rego` | Rego, the language of Open Policy Agent | 21 KB |
| `github.com/xo/transit/grammars/nextflow` | Nextflow | 51 KB |
| `github.com/xo/transit/grammars/properties` | Java properties | 9 KB |
| `github.com/xo/transit/grammars/ninja` | the build files of Ninja | 17 KB |
| `github.com/xo/transit/grammars/ada` | Ada | 33 KB |
| `github.com/xo/transit/grammars/cobol` | COBOL, in the fixed form and the free form | 92 KB |
| `github.com/xo/transit/grammars/abap` | ABAP | 80 KB |
| `github.com/xo/transit/grammars/apex` | Apex | 50 KB |
| `github.com/xo/transit/grammars/gdscript` | GDScript | 32 KB |
| `github.com/xo/transit/grammars/haxe` | Haxe | 29 KB |
| `github.com/xo/transit/grammars/v` | V | 35 KB |
| `github.com/xo/transit/grammars/odin` | Odin | 28 KB |
| `github.com/xo/transit/grammars/rescript` | ReScript | 41 KB |
| `github.com/xo/transit/grammars/purescript` | PureScript | 25 KB |
| `github.com/xo/transit/grammars/asciidoc` | AsciiDoc | 105 KB |
| `github.com/xo/transit/grammars/org` | Org mode | 89 KB |
| `github.com/xo/transit/grammars/typst` | Typst | 53 KB |
| `github.com/xo/transit/grammars/bibtex` | BibTeX and BibLaTeX | 18 KB |
| `github.com/xo/transit/grammars/plantuml` | PlantUML | 115 KB |

These are the grammars of the third batch of tier 4 (D173):

| Package | Language | `parser.go` |
| --- | --- | --- |
| `github.com/xo/transit/grammars/standardml` | Standard ML | 27 KB |
| `github.com/xo/transit/grammars/fennel` | Fennel | 33 KB |
| `github.com/xo/transit/grammars/forth` | Forth | 84 KB |
| `github.com/xo/transit/grammars/smalltalk` | Smalltalk, with the chunk format | 57 KB |
| `github.com/xo/transit/grammars/wolfram` | the Wolfram Language | 91 KB |
| `github.com/xo/transit/grammars/lean` | Lean 4 and Lean 3 | 64 KB |
| `github.com/xo/transit/grammars/rocq` | Rocq, formerly Coq | 58 KB |
| `github.com/xo/transit/grammars/agda` | Agda | 36 KB |
| `github.com/xo/transit/grammars/idris` | Idris | 35 KB |
| `github.com/xo/transit/grammars/tla` | TLA+, with PlusCal | 55 KB |
| `github.com/xo/transit/grammars/applescript` | AppleScript | 65 KB |
| `github.com/xo/transit/grammars/autohotkey` | AutoHotkey 1 and 2 | 62 KB |
| `github.com/xo/transit/grammars/vbscript` | VBScript | 29 KB |
| `github.com/xo/transit/grammars/actionscript` | ActionScript 3 | 30 KB |
| `github.com/xo/transit/grammars/sas` | SAS | 79 KB |
| `github.com/xo/transit/grammars/hack` | Hack | 55 KB |
| `github.com/xo/transit/grammars/vala` | Vala | 48 KB |
| `github.com/xo/transit/grammars/luau` | Luau | 31 KB |
| `github.com/xo/transit/grammars/mojo` | Mojo | 46 KB |
| `github.com/xo/transit/grammars/hare` | Hare | 32 KB |
| `github.com/xo/transit/grammars/opencl` | OpenCL | 54 KB |
| `github.com/xo/transit/grammars/llvm` | the text form of LLVM IR | 89 KB |
| `github.com/xo/transit/grammars/gas` | the assembler of GNU | 27 KB |
| `github.com/xo/transit/grammars/linkerscript` | the linker scripts of GNU ld | 64 KB |
| `github.com/xo/transit/grammars/openscad` | OpenSCAD | 18 KB |
| `github.com/xo/transit/grammars/freemarker` | FreeMarker, with the HTML around it | 35 KB |
| `github.com/xo/transit/grammars/velocity` | Velocity, with the HTML around it | 30 KB |
| `github.com/xo/transit/grammars/jsp` | Java Server Pages, with the HTML around them | 18 KB |
| `github.com/xo/transit/grammars/heex` | EEx and HEEx, with the HTML around them | 30 KB |
| `github.com/xo/transit/grammars/gotemplate` | the templates of Go, with the HTML around them | 15 KB |
| `github.com/xo/transit/grammars/wikitext` | Wikitext, the markup of MediaWiki | 86 KB |
| `github.com/xo/transit/grammars/roff` | Roff, with the macros of man and mdoc | 53 KB |
| `github.com/xo/transit/grammars/textile` | Textile | 105 KB |
| `github.com/xo/transit/grammars/po` | the catalogs of gettext | 24 KB |
| `github.com/xo/transit/grammars/pod` | Pod, the documentation of Perl | 61 KB |
| `github.com/xo/transit/grammars/jq` | jq | 17 KB |
| `github.com/xo/transit/grammars/apacheconf` | the configuration of Apache httpd | 46 KB |
| `github.com/xo/transit/grammars/antlr` | ANTLR 4 and ANTLR 3 | 33 KB |
| `github.com/xo/transit/grammars/ebnf` | EBNF, in the forms of ISO 14977 and W3C | 22 KB |
| `github.com/xo/transit/grammars/capnp` | Cap'n Proto | 15 KB |

The injection queries join them. The grammar `markdown` gives a code block
to the language of its info string, `htmllite` gives a script to
`javascriptlite` and a style to `css`, and `shellsession` and `dockerfile`
give their commands to `shell`. `jinja`, `handlebars`, `liquid` and `twig`
give the text between their tags to `htmllite`, and so do `blade`,
`mustache`, `smarty`, `razor`, `freemarker`, `velocity`, `jsp` and
`gotemplate`. For a chart of Helm, `gotemplate` has the query
`injections-yaml.scm`, which gives the text to `yaml` (D175).

The package `github.com/xo/transit/fence` maps the word of a code block,
such as `sh`, `yml`, `rust,ignore` or `{.python}`, to the name of its
language in Linguist, which GitHub uses too (D146). `fence.Lookup("yml")`
returns `YAML`. The package imports no grammar, and the consumer maps each
name to the grammar packages that it imports.

Some grammars ship queries written for Neovim, which transit does not support
now. [docs/NEOVIM.md](docs/NEOVIM.md) lists them.

## Differences from upstream

transit differs from upstream tree-sitter only where a decision says so:

1. For a `grammar.json` that is not valid JSON, the generator gives the error
   text of Go's `encoding/json` (D66).
2. Two nodes compare with `==`, which also compares their positions.
   `Node.Equal` compares them as `ts_node_eq` does (D68).
3. The Go backend stops with an error for a large character set of
   surrogates only, where the C code of upstream reads past its array (D78).
4. A query stays correct when a pattern that starts with `_` is disabled. In
   upstream, the query can then lose matches or read outside its table (D174).

transit also adds an API that upstream does not have, one decision each
(D28). [docs/UPSTREAM.md](docs/UPSTREAM.md) says when one can be made, and
[docs/API.md](docs/API.md) gives each one:

1. `Parser.StatesAt` gives the parse states at a byte offset, before the
   parser recovers from an error (D57, D70).
2. `NodeType`, `FieldInfo` and `NodeKind` give `node-types.json` in Go, as
   the function `NodeTypes` of a grammar package returns it (D76).
3. `inject.WithReplacer` replaces the text of nodes before a layer is parsed
   (D101).
4. `inject.Layer.Text` and `inject.Layer.StatesAt` give the text that a layer
   parses and the parse states of the layer at an offset (D111).

transit does not evaluate the predicates of Neovim, and upstream does not
either ([docs/NEOVIM.md](docs/NEOVIM.md)).

## Documents

These documents are for a person who changes transit.
[CONTRIBUTING.md](CONTRIBUTING.md) says how to change it, and
[AGENTS.md](AGENTS.md) holds the rules for a coding agent, which also hold
for a person. The folder `docs/` holds the other documents:

| Document | What it holds |
| --- | --- |
| [docs/PLAN.md](docs/PLAN.md) | the status of the work, the plan, the testing plan, the phases and any open question |
| [docs/GRAMMAR.md](docs/GRAMMAR.md) | the rules for adding a grammar and porting its scanner |
| [docs/CANDIDATES.md](docs/CANDIDATES.md) | the set of grammars that the maintainer accepted, and how it was measured |
| [docs/API.md](docs/API.md) | the target Go API, from the working C example |
| [docs/UPSTREAM.md](docs/UPSTREAM.md) | the rules for porting upstream tree-sitter and each change that it makes |
| [docs/RLINE.md](docs/RLINE.md) | what rline gets from transit, for the coding agents that work in rline |
| [docs/USQL.md](docs/USQL.md) | what usql gets from transit, for the coding agents that work in usql |
| [docs/NEOVIM.md](docs/NEOVIM.md) | the predicates of Neovim that transit does not support, and the grammars whose queries use them |
| [docs/BACKLOG.md](docs/BACKLOG.md) | the work that is known and not done |
| [docs/decisions/](docs/decisions/README.md) | every decision, one file each, with an index |

## License

transit is under the MIT license. See [LICENSE](LICENSE). Upstream
tree-sitter is under the MIT license too, and `LICENSE` keeps its copyright
line. Each grammar keeps the license of its own repository.

<div align="center">
  <a href="https://github.com/xo/usql" title="A command line client for many databases">usql</a> |
  <a href="https://github.com/xo/dburl" title="Database connection URLs">dburl</a> |
  <a href="https://github.com/xo/dbmeta" title="Database metadata">dbmeta</a> |
  <a href="https://github.com/xo/dbimp" title="Database drivers in pure Go">dbimp</a> |
  <a href="https://github.com/xo/cql" title="A database/sql driver for Cassandra">cql</a> |
  <a href="https://github.com/xo/dbtpl" title="Go code generated from a database">dbtpl</a> |
  <a href="https://github.com/xo/tblfmt" title="Tables of database results">tblfmt</a> |
  <a href="https://github.com/xo/rline" title="The line editor of usql">rline</a> |
  <a href="https://github.com/xo/transit" title="tree-sitter in pure Go, this project">transit</a>
</div>

[site]: https://transit.xoxo.sh
[ts]: https://github.com/tree-sitter/tree-sitter
[rline]: https://github.com/xo/rline
[usql]: https://github.com/xo/usql
