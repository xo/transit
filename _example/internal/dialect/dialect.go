// Package dialect holds what the two sample programs share: the SQL dialects
// that they know, the options of the usql grammar for each dialect, and the
// placeholders that take the place of the variables of usql in a SQL
// statement.
//
// usql keeps this match of a dialect to a grammar itself, because transit
// knows nothing about the dialects (docs/USQL.md).
package dialect

import (
	"bytes"
	"context"
	"fmt"
	"io/fs"
	"slices"

	"github.com/xo/transit"
	"github.com/xo/transit/grammars/clickhouse"
	"github.com/xo/transit/grammars/cql"
	"github.com/xo/transit/grammars/duckdb"
	"github.com/xo/transit/grammars/mysql"
	"github.com/xo/transit/grammars/oracle"
	"github.com/xo/transit/grammars/postgres/plpgsql"
	"github.com/xo/transit/grammars/postgres/postgres"
	"github.com/xo/transit/grammars/sql"
	"github.com/xo/transit/grammars/sqlite3"
	"github.com/xo/transit/grammars/sqlserver"
	"github.com/xo/transit/grammars/trino"
	"github.com/xo/transit/grammars/usql"
	"github.com/xo/transit/inject"
)

// Dialect is a SQL dialect: the options of the usql grammar for it, and the
// SQL grammar that parses its statements.
type Dialect struct {
	Name     string
	Options  usql.Options
	Language func() *transit.Language
	Queries  fs.FS
	Keywords func() []string
}

// dialects are the dialects that the flag -dialect chooses from. The
// options are those of the syntax of each dialect in dbmeta. MySQL, Oracle,
// SQL Server, PostgreSQL and SQLite also turn on BeginEndBlocks, so that a
// stored program is one statement (D112), and so does Trino, whose SQL
// routines have a body of BEGIN ... END. Presto and Athena refuse
// BEGIN ... END, so they do not turn it on, and they share the Trino
// grammar (D127). Oracle also turns on AnonymousBlocks, so that an
// anonymous block is one statement (D128). CQL also turns on Batches, so
// that a batch is one statement. Each dialect is SQL, so each turns on
// DashComments (D139). SQL Server and SQLite quote a name in square
// brackets, so they turn on Brackets (D140). MySQL and ClickHouse turn on
// BackslashEscapes, as dbmeta does (D142).
// PostgreSQL, DuckDB, SQL Server and ClickHouse turn on NestedComments, as
// the scanners of their grammars nest a block comment (D170).
var dialects = []Dialect{
	{"athena", usql.Options{BlockComments: true, DashComments: true}, trino.Language, trino.Queries, trino.Keywords},
	{"clickhouse", usql.Options{DollarQuotes: true, BlockComments: true, SlashComments: true, HashComments: true, Backticks: true, DashComments: true, BackslashEscapes: true, NestedComments: true}, clickhouse.Language, clickhouse.Queries, clickhouse.Keywords},
	{"cql", usql.Options{DollarQuotes: true, BlockComments: true, SlashComments: true, Batches: true, DashComments: true}, cql.Language, cql.Queries, cql.Keywords},
	{"duckdb", usql.Options{DollarQuotes: true, BlockComments: true, DashComments: true, NestedComments: true}, duckdb.Language, duckdb.Queries, duckdb.Keywords},
	{"generic", usql.Options{BlockComments: true, DashComments: true}, sql.Language, sql.Queries, sql.Keywords},
	{"mysql", usql.Options{BlockComments: true, HashComments: true, Backticks: true, BeginEndBlocks: true, DashComments: true, BackslashEscapes: true}, mysql.Language, mysql.Queries, mysql.Keywords},
	{"oracle", usql.Options{BlockComments: true, BeginEndBlocks: true, AnonymousBlocks: true, DashComments: true}, oracle.Language, oracle.Queries, oracle.Keywords},
	{"postgres", usql.Options{DollarQuotes: true, BlockComments: true, BeginEndBlocks: true, DashComments: true, NestedComments: true}, postgres.Language, postgres.Queries, postgres.Keywords},
	{"presto", usql.Options{BlockComments: true, DashComments: true}, trino.Language, trino.Queries, trino.Keywords},
	{"sqlite3", usql.Options{BlockComments: true, Backticks: true, BeginEndBlocks: true, DashComments: true, Brackets: true}, sqlite3.Language, sqlite3.Queries, sqlite3.Keywords},
	{"sqlserver", usql.Options{BlockComments: true, BeginEndBlocks: true, DashComments: true, Brackets: true, NestedComments: true}, sqlserver.Language, sqlserver.Queries, sqlserver.Keywords},
	{"trino", usql.Options{BlockComments: true, BeginEndBlocks: true, DashComments: true}, trino.Language, trino.Queries, trino.Keywords},
}

// Grammar is a grammar that the SQL grammar of a dialect gives embedded code
// to, such as the grammar plpgsql for the body of a function of PostgreSQL.
type Grammar struct {
	Name     string
	Language func() *transit.Language
	Queries  fs.FS
}

// embedding is what the SQL grammar of a dialect embeds: the grammars that
// its injection query names, and the replacer of the SQL grammar.
type embedding struct {
	grammars []Grammar
	replacer inject.Replacer
}

// embeddings gives what the SQL grammar of each dialect embeds. Only the
// grammar postgres gives code to another grammar of the repository: the body
// of a function or of a DO block goes to plpgsql or to postgres (D153).
// postgres.Replacer makes single the quotes of such a body in single quotes
// (D165). The other dialects give no code to another grammar.
var embeddings = map[string]embedding{
	"postgres": {[]Grammar{{"plpgsql", plpgsql.Language, plpgsql.Queries}}, postgres.Replacer},
}

// Embedded returns the grammars that the SQL grammar of d gives embedded
// code to, or nil.
func (d Dialect) Embedded() []Grammar {
	return embeddings[d.Name].grammars
}

// Names returns the names of the dialects, sorted.
func Names() []string {
	names := make([]string, len(dialects))
	for i, d := range dialects {
		names[i] = d.Name
	}
	return names
}

// Get returns the dialect of a name, and false for a name that is not one.
func Get(name string) (Dialect, bool) {
	i := slices.IndexFunc(dialects, func(d Dialect) bool { return d.Name == name })
	if i < 0 {
		return Dialect{}, false
	}
	return dialects[i], true
}

// Query returns the text of the query file name of the queries fsys, such as
// "highlights.scm", or "" when the grammar has no such file.
func Query(fsys fs.FS, name string) string {
	b, err := fs.ReadFile(fsys, "queries/"+name)
	if err != nil {
		return ""
	}
	return string(b)
}

// Injector gives the layers of a text of usql: the usql layer, a layer of
// the SQL grammar of the dialect for each statement, and a layer for each
// body of embedded code in a statement, such as the body of a function of
// PostgreSQL.
type Injector struct {
	usql *inject.Config
	// configs gives the configuration of each name that an injection query
	// names: sql and the name of the dialect for the SQL grammar, and the
	// name of each grammar that the SQL grammar embeds.
	configs map[string]*inject.Config
	// replacer is the replacer of the SQL grammar, or nil.
	replacer inject.Replacer
}

// NewInjector compiles the injection query of the usql grammar with the
// options of d. The SQL grammar gets its injection query only when it embeds
// a grammar of the repository, and each grammar that it embeds gets its own.
// So the layer of a statement of any other dialect gets no injections of its
// own.
func NewInjector(d Dialect) (*Injector, error) {
	u, err := inject.NewConfig(usql.LanguageFor(d.Options), "usql", Query(usql.Queries, "injections.scm"))
	if err != nil {
		return nil, fmt.Errorf("compiling the injection query of usql: %w", err)
	}
	e := embeddings[d.Name]
	query := ""
	if len(e.grammars) != 0 {
		query = Query(d.Queries, "injections.scm")
	}
	s, err := inject.NewConfig(d.Language(), d.Name, query)
	if err != nil {
		return nil, fmt.Errorf("compiling the injection query of %s: %w", d.Name, err)
	}
	configs := map[string]*inject.Config{"sql": s, d.Name: s}
	for _, g := range e.grammars {
		c, err := inject.NewConfig(g.Language(), g.Name, Query(g.Queries, "injections.scm"))
		if err != nil {
			return nil, fmt.Errorf("compiling the injection query of %s: %w", g.Name, err)
		}
		configs[g.Name] = c
	}
	return &Injector{usql: u, configs: configs, replacer: e.replacer}, nil
}

// Usql returns the language of the usql grammar with the options of the
// dialect.
func (i *Injector) Usql() *transit.Language {
	return i.usql.Language()
}

// Layers parses src with the usql grammar, and parses each statement with
// the SQL grammar of the dialect. The injection query of usql names the
// language sql for a statement, and the host maps that name to its dialect.
// The usql grammar also names bash for a shell command, and the programs
// skip it. The replacer gives Placeholder each node of the usql layer, and
// the replacer of the SQL grammar each node of a layer of that grammar.
func (i *Injector) Layers(ctx context.Context, p *transit.Parser, src []byte) ([]inject.Layer, error) {
	lookup := func(name string) (*inject.Config, bool) {
		c, ok := i.configs[name]
		return c, ok
	}
	layers, err := i.usql.Layers(ctx, p, src, lookup, inject.WithOffset(), inject.WithReplacer(i.replace))
	if err != nil {
		return nil, fmt.Errorf("finding the layers: %w", err)
	}
	return layers, nil
}

// replace is the replacer of every layer. It gives a node of the usql layer
// to Placeholder, and a node of a layer of the SQL grammar to the replacer
// of that grammar.
func (i *Injector) replace(name string, n transit.Node, src []byte) ([]byte, bool) {
	switch {
	case n.Language() == i.usql.Language():
		return Placeholder(name, n, src)
	case i.replacer != nil && n.Language() == i.configs["sql"].Language():
		return i.replacer(name, n, src)
	}
	return nil, false
}

// Placeholder is the inject.Replacer of a variable of usql. It gives a
// placeholder of the same length that a SQL grammar accepts: an identifier
// for :name, a string for :'name', a quoted identifier for :"name", and
// TRUE for :{?name}, as docs/API.md shows.
func Placeholder(_ string, n transit.Node, src []byte) ([]byte, bool) {
	if n.Kind() != "variable" {
		return nil, false
	}
	name, ok := n.ChildByFieldName("name")
	if !ok {
		return nil, false
	}
	text := src[n.StartByte():n.EndByte()]
	id := "_" + string(src[name.StartByte():name.EndByte()])
	switch {
	case bytes.HasPrefix(text, []byte(":{?")):
		return append([]byte("TRUE"), bytes.Repeat([]byte(" "), len(text)-4)...), true
	case bytes.HasPrefix(text, []byte(":'")):
		return []byte("'" + id + "'"), true
	case bytes.HasPrefix(text, []byte(`:"`)):
		return []byte(`"` + id + `"`), true
	}
	return []byte(id), true
}
