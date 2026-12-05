package main

import (
	"bytes"
	"io/fs"
	"path"
	"path/filepath"
	"slices"
	"strings"

	"github.com/xo/transit"
	"github.com/xo/transit/grammars/bash"
	"github.com/xo/transit/grammars/c"
	"github.com/xo/transit/grammars/clickhouse"
	"github.com/xo/transit/grammars/cpp"
	"github.com/xo/transit/grammars/cql"
	"github.com/xo/transit/grammars/duckdb"
	"github.com/xo/transit/grammars/embeddedtemplate"
	golang "github.com/xo/transit/grammars/go"
	"github.com/xo/transit/grammars/graphql"
	"github.com/xo/transit/grammars/html"
	"github.com/xo/transit/grammars/java"
	"github.com/xo/transit/grammars/javascript"
	"github.com/xo/transit/grammars/jsdoc"
	"github.com/xo/transit/grammars/json"
	"github.com/xo/transit/grammars/mysql"
	"github.com/xo/transit/grammars/neo4j"
	"github.com/xo/transit/grammars/oracle"
	"github.com/xo/transit/grammars/php/php"
	"github.com/xo/transit/grammars/php/phponly"
	"github.com/xo/transit/grammars/postgres/plpgsql"
	"github.com/xo/transit/grammars/postgres/postgres"
	"github.com/xo/transit/grammars/python"
	"github.com/xo/transit/grammars/ruby"
	"github.com/xo/transit/grammars/rust"
	"github.com/xo/transit/grammars/sparql"
	"github.com/xo/transit/grammars/sql"
	"github.com/xo/transit/grammars/sqlite3"
	"github.com/xo/transit/grammars/sqlserver"
	"github.com/xo/transit/grammars/surrealdb"
	"github.com/xo/transit/grammars/trino"
	"github.com/xo/transit/grammars/typescript/tsx"
	"github.com/xo/transit/grammars/typescript/typescript"
	"github.com/xo/transit/grammars/usql"
	"github.com/xo/transit/grammars/ydb"
)

// The names of the highlight query and of the injection query of a grammar,
// under queries/.
const (
	highlightsQuery = "highlights.scm"
	injectionsQuery = "injections.scm"
	// xoHighlightsQuery is the highlight query that xo writes for a grammar
	// whose highlight query is copied from its repository. It comes after
	// the copied query, so its patterns win (D151).
	xoHighlightsQuery = "highlights-xo.scm"
)

// language is a language that the command highlights: a grammar package,
// the queries that highlight it, and the names that find it.
type language struct {
	// name is the name of the language on the command line, and the name of
	// its sample in samples/.
	name string
	// aliases are other names of the language, which --lang and an
	// injection query can give.
	aliases []string
	// extensions are the extensions of the files of the language, without
	// the dot.
	extensions []string
	// filenames are whole names of files of the language, such as Rakefile.
	filenames []string
	// interpreters are the commands of a #! line of a script of the
	// language.
	interpreters []string
	// grammar returns the language of the grammar package.
	grammar func() *transit.Language
	// queries holds the queries of the grammar package.
	queries fs.FS
	// highlights and injections are the paths under queries/ of the
	// highlight queries and of the injection queries, in the order of the
	// tree-sitter.json of the grammar. A test makes sure of it.
	highlights, injections []string
}

// languages holds each language, sorted by name. Each grammar package of
// the repository has one, and the grammar embedded_template has two, one for
// each injection query that its tree-sitter.json names: erb and ejs.
var languages = []*language{
	{
		name:         "bash",
		aliases:      []string{"sh", "shell", "zsh"},
		extensions:   []string{"sh", "bash", "zsh"},
		filenames:    []string{".bashrc", ".bash_profile", ".profile", ".zshrc"},
		interpreters: []string{"bash", "sh", "zsh"},
		grammar:      bash.Language,
		queries:      bash.Queries,
		highlights:   []string{highlightsQuery, xoHighlightsQuery},
	},
	{
		name:       "c",
		aliases:    []string{"h"},
		extensions: []string{"c", "h"},
		grammar:    c.Language,
		queries:    c.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "clickhouse",
		aliases:    []string{"ch"},
		extensions: []string{"clickhouse"},
		grammar:    clickhouse.Language,
		queries:    clickhouse.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "cpp",
		aliases:    []string{"c++", "cc", "cxx"},
		extensions: []string{"cc", "cpp", "cxx", "c++", "hpp", "hxx", "hh", "h++"},
		grammar:    cpp.Language,
		queries:    cpp.Queries,
		highlights: []string{"c/highlights.scm", highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "cql",
		aliases:    []string{"cassandra", "scylla", "scylladb"},
		extensions: []string{"cql"},
		grammar:    cql.Language,
		queries:    cql.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "cypher",
		aliases:    []string{"neo4j"},
		extensions: []string{"cypher", "cyp"},
		grammar:    neo4j.Language,
		queries:    neo4j.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "duckdb",
		extensions: []string{"duckdb"},
		grammar:    duckdb.Language,
		queries:    duckdb.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "ejs",
		extensions: []string{"ejs"},
		grammar:    embeddedtemplate.Language,
		queries:    embeddedtemplate.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{"injections-ejs.scm"},
	},
	{
		name:       "erb",
		aliases:    []string{"embedded_template", "embeddedtemplate"},
		extensions: []string{"erb"},
		grammar:    embeddedtemplate.Language,
		queries:    embeddedtemplate.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{"injections-erb.scm"},
	},
	{
		name:       "go",
		aliases:    []string{"golang"},
		extensions: []string{"go"},
		grammar:    golang.Language,
		queries:    golang.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "graphql",
		aliases:    []string{"gql"},
		extensions: []string{"graphql", "graphqls", "gql"},
		grammar:    graphql.Language,
		queries:    graphql.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "html",
		aliases:    []string{"htm", "xhtml"},
		extensions: []string{"html", "htm", "xhtml"},
		grammar:    html.Language,
		queries:    html.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "java",
		extensions: []string{"java"},
		grammar:    java.Language,
		queries:    java.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "javascript",
		aliases:      []string{"js", "jsx", "node", "mjs", "cjs"},
		extensions:   []string{"js", "mjs", "cjs", "jsx"},
		interpreters: []string{"node", "nodejs"},
		grammar:      javascript.Language,
		queries:      javascript.Queries,
		highlights:   []string{highlightsQuery, "highlights-jsx.scm", "highlights-params.scm"},
		injections:   []string{injectionsQuery},
	},
	{
		name:       "jsdoc",
		grammar:    jsdoc.Language,
		queries:    jsdoc.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "json",
		extensions: []string{"json"},
		filenames:  []string{".prettierrc", ".babelrc", ".eslintrc"},
		grammar:    json.Language,
		queries:    json.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "mysql",
		aliases:    []string{"mariadb"},
		extensions: []string{"mysql"},
		grammar:    mysql.Language,
		queries:    mysql.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "oracle",
		aliases:    []string{"plsql", "pl/sql"},
		extensions: []string{"pls", "pks", "pkb", "pck"},
		grammar:    oracle.Language,
		queries:    oracle.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:         "php",
		extensions:   []string{"php", "phtml"},
		interpreters: []string{"php"},
		grammar:      php.Language,
		queries:      php.Queries,
		highlights:   []string{highlightsQuery},
		injections:   []string{injectionsQuery, "injections-text.scm"},
	},
	{
		name:       "php_only",
		aliases:    []string{"phponly"},
		grammar:    phponly.Language,
		queries:    phponly.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "plpgsql",
		grammar:    plpgsql.Language,
		queries:    plpgsql.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "postgres",
		aliases:    []string{"postgresql", "pgsql", "pg"},
		extensions: []string{"pgsql"},
		grammar:    postgres.Language,
		queries:    postgres.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:         "python",
		aliases:      []string{"py", "python3"},
		extensions:   []string{"py", "pyi", "pyw"},
		interpreters: []string{"python", "python3", "python2"},
		grammar:      python.Language,
		queries:      python.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "ruby",
		aliases:      []string{"rb"},
		extensions:   []string{"rb", "rake", "gemspec", "ru"},
		filenames:    []string{"Rakefile", "Gemfile", "Guardfile", "Vagrantfile"},
		interpreters: []string{"ruby"},
		grammar:      ruby.Language,
		queries:      ruby.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "rust",
		aliases:    []string{"rs"},
		extensions: []string{"rs"},
		grammar:    rust.Language,
		queries:    rust.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		// the grammar has no queries, so its text has no colors yet
		name:       "sparql",
		aliases:    []string{"rq"},
		extensions: []string{"sparql", "rq"},
		grammar:    sparql.Language,
		queries:    sparql.Queries,
	},
	{
		name:       "sql",
		extensions: []string{"sql"},
		grammar:    sql.Language,
		queries:    sql.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "sqlite3",
		aliases:    []string{"sqlite"},
		extensions: []string{"sqlite3"},
		grammar:    sqlite3.Language,
		queries:    sqlite3.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "sqlserver",
		aliases:    []string{"mssql", "tsql", "t-sql"},
		extensions: []string{"tsql"},
		grammar:    sqlserver.Language,
		queries:    sqlserver.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "surrealql",
		aliases:    []string{"surrealdb", "surql"},
		extensions: []string{"surql", "surrealql"},
		grammar:    surrealdb.Language,
		queries:    surrealdb.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "trino",
		aliases:    []string{"presto", "athena"},
		extensions: []string{"trino"},
		grammar:    trino.Language,
		queries:    trino.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "tsx",
		extensions: []string{"tsx"},
		grammar:    tsx.Language,
		queries:    tsx.Queries,
		highlights: []string{highlightsQuery, "javascript/highlights-jsx.scm", "javascript/highlights.scm"},
		injections: []string{"javascript/injections.scm"},
	},
	{
		name:       "typescript",
		aliases:    []string{"ts", "mts", "cts"},
		extensions: []string{"ts", "mts", "cts"},
		grammar:    typescript.Language,
		queries:    typescript.Queries,
		highlights: []string{highlightsQuery, "javascript/highlights.scm"},
		injections: []string{"javascript/injections.scm"},
	},
	{
		name:       "usql",
		grammar:    usql.Language,
		queries:    usql.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "yql",
		aliases:    []string{"ydb"},
		extensions: []string{"yql"},
		grammar:    ydb.Language,
		queries:    ydb.Queries,
		highlights: []string{highlightsQuery},
	},
}

// findLanguage returns the language of a name or an alias, ignoring case.
func findLanguage(name string) (*language, bool) {
	name = strings.ToLower(strings.TrimSpace(name))
	for _, l := range languages {
		if l.name == name || slices.Contains(l.aliases, name) {
			return l, true
		}
	}
	return nil, false
}

// detectLanguage returns the language of a file from its name, and then
// from the #! line of its text. It returns false when it finds none.
func detectLanguage(name string, src []byte) (*language, bool) {
	if name != "" {
		base := filepath.Base(name)
		for _, l := range languages {
			if slices.Contains(l.filenames, base) {
				return l, true
			}
		}
		if ext := strings.ToLower(strings.TrimPrefix(path.Ext(base), ".")); ext != "" {
			for _, l := range languages {
				if slices.Contains(l.extensions, ext) {
					return l, true
				}
			}
		}
	}
	if interpreter := shebang(src); interpreter != "" {
		for _, l := range languages {
			if slices.Contains(l.interpreters, interpreter) {
				return l, true
			}
		}
	}
	return nil, false
}

// shebang returns the command of the #! line at the start of src, such as
// python3 for "#!/usr/bin/env python3" or for "#!/usr/bin/python3 -u". It
// returns "" when src does not start with #!.
func shebang(src []byte) string {
	if !bytes.HasPrefix(src, []byte("#!")) {
		return ""
	}
	line, _, _ := bytes.Cut(src[2:], []byte("\n"))
	fields := strings.Fields(string(line))
	if len(fields) == 0 {
		return ""
	}
	command := path.Base(fields[0])
	if command == "env" {
		command = ""
		for _, f := range fields[1:] {
			// env -S and the assignments of env come before the command
			if strings.HasPrefix(f, "-") || strings.Contains(f, "=") {
				continue
			}
			command = path.Base(f)
			break
		}
	}
	// a version, as in python3.12, does not change the language
	if i := strings.IndexFunc(command, func(r rune) bool { return r == '.' }); i > 0 {
		command = command[:i]
	}
	return command
}

// readQueries joins the queries of paths in the queries of a language. A
// path that the grammar package does not hold is an error of the table, and
// the test of the command finds it.
func (l *language) readQueries(paths []string) (string, error) {
	var b strings.Builder
	for _, p := range paths {
		data, err := fs.ReadFile(l.queries, path.Join("queries", p))
		if err != nil {
			return "", err
		}
		b.Write(data)
		b.WriteString("\n")
	}
	return b.String(), nil
}
