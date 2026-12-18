package main

import (
	"bytes"
	"io/fs"
	"path"
	"path/filepath"
	"slices"
	"strings"

	"github.com/xo/transit"
	"github.com/xo/transit/fence"
	"github.com/xo/transit/grammars/batchfile"
	"github.com/xo/transit/grammars/clickhouse"
	"github.com/xo/transit/grammars/clite"
	"github.com/xo/transit/grammars/cpplite"
	"github.com/xo/transit/grammars/cql"
	"github.com/xo/transit/grammars/csharp"
	"github.com/xo/transit/grammars/css"
	"github.com/xo/transit/grammars/diff"
	"github.com/xo/transit/grammars/dockerfile"
	"github.com/xo/transit/grammars/dotenv"
	"github.com/xo/transit/grammars/duckdb"
	"github.com/xo/transit/grammars/embeddedtemplate"
	"github.com/xo/transit/grammars/gitconfig"
	"github.com/xo/transit/grammars/gitignore"
	"github.com/xo/transit/grammars/golite"
	"github.com/xo/transit/grammars/graphqllite"
	"github.com/xo/transit/grammars/hcl"
	"github.com/xo/transit/grammars/htmllite"
	"github.com/xo/transit/grammars/ini"
	"github.com/xo/transit/grammars/javalite"
	"github.com/xo/transit/grammars/javascriptlite"
	"github.com/xo/transit/grammars/jsonlite"
	"github.com/xo/transit/grammars/kotlin"
	"github.com/xo/transit/grammars/lua"
	"github.com/xo/transit/grammars/makefile"
	"github.com/xo/transit/grammars/markdown"
	"github.com/xo/transit/grammars/mysql"
	"github.com/xo/transit/grammars/neo4j"
	"github.com/xo/transit/grammars/nginx"
	"github.com/xo/transit/grammars/oracle"
	"github.com/xo/transit/grammars/phplite"
	"github.com/xo/transit/grammars/postgres/plpgsql"
	"github.com/xo/transit/grammars/postgres/postgres"
	"github.com/xo/transit/grammars/powershell"
	"github.com/xo/transit/grammars/protobuf"
	"github.com/xo/transit/grammars/pythonlite"
	"github.com/xo/transit/grammars/rubylite"
	"github.com/xo/transit/grammars/rustlite"
	"github.com/xo/transit/grammars/shell"
	"github.com/xo/transit/grammars/shellsession"
	"github.com/xo/transit/grammars/sparql"
	"github.com/xo/transit/grammars/sql"
	"github.com/xo/transit/grammars/sqlite3"
	"github.com/xo/transit/grammars/sqlserver"
	"github.com/xo/transit/grammars/surrealdb"
	"github.com/xo/transit/grammars/swift"
	"github.com/xo/transit/grammars/toml"
	"github.com/xo/transit/grammars/trino"
	"github.com/xo/transit/grammars/typescriptlite"
	"github.com/xo/transit/grammars/usql"
	"github.com/xo/transit/grammars/xml"
	"github.com/xo/transit/grammars/yaml"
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
	// linguist are the names of the languages of Linguist that the language
	// reads. A fence word of Markdown that is not a name or an alias finds
	// the language through them and the package fence (D146).
	linguist []string
	// grammar returns the language of the grammar package.
	grammar func() *transit.Language
	// queries holds the queries of the grammar package.
	queries fs.FS
	// highlights and injections are the paths under queries/ of the
	// highlight queries and of the injection queries, in the order of the
	// tree-sitter.json of the grammar. A test makes sure of it.
	highlights, injections []string
}

// languages holds each language, sorted by name. Each grammar package that
// the command imports has one, and the grammar embedded_template has two, one
// for each injection query that its tree-sitter.json names: erb and ejs.
// Where xo wrote a small grammar for a language that has a fixture grammar,
// the language takes the small grammar, which keeps the command small
// (D145, D157).
var languages = []*language{
	{
		name:       "batchfile",
		aliases:    []string{"bat", "batch", "cmd"},
		extensions: []string{"bat", "cmd"},
		linguist:   []string{"Batchfile"},
		grammar:    batchfile.Language,
		queries:    batchfile.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "c",
		aliases:    []string{"h", "clite"},
		extensions: []string{"c", "h"},
		linguist:   []string{"C"},
		grammar:    clite.Language,
		queries:    clite.Queries,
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
		aliases:    []string{"c++", "cc", "cxx", "hpp", "cpplite"},
		extensions: []string{"cc", "cpp", "cxx", "c++", "hpp", "hxx", "hh", "h++"},
		linguist:   []string{"C++"},
		grammar:    cpplite.Language,
		queries:    cpplite.Queries,
		highlights: []string{highlightsQuery},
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
		name:       "csharp",
		aliases:    []string{"cs", "c#"},
		extensions: []string{"cs", "csx"},
		linguist:   []string{"C#"},
		grammar:    csharp.Language,
		queries:    csharp.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "css",
		extensions: []string{"css"},
		linguist:   []string{"CSS"},
		grammar:    css.Language,
		queries:    css.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "cypher",
		aliases:    []string{"neo4j"},
		extensions: []string{"cypher", "cyp"},
		linguist:   []string{"Cypher"},
		grammar:    neo4j.Language,
		queries:    neo4j.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "diff",
		aliases:    []string{"patch", "udiff"},
		extensions: []string{"diff", "patch"},
		linguist:   []string{"Diff"},
		grammar:    diff.Language,
		queries:    diff.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "dockerfile",
		aliases:    []string{"containerfile", "docker"},
		extensions: []string{"dockerfile", "containerfile"},
		filenames:  []string{"Dockerfile", "Containerfile"},
		linguist:   []string{"Dockerfile"},
		grammar:    dockerfile.Language,
		queries:    dockerfile.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "dotenv",
		aliases:    []string{"env"},
		extensions: []string{"env"},
		filenames:  []string{".env", ".env.example", ".env.local"},
		linguist:   []string{"Dotenv"},
		grammar:    dotenv.Language,
		queries:    dotenv.Queries,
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
		linguist:   []string{"EJS"},
		grammar:    embeddedtemplate.Language,
		queries:    embeddedtemplate.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{"injections-ejs.scm"},
	},
	{
		name:       "erb",
		aliases:    []string{"embedded_template", "embeddedtemplate"},
		extensions: []string{"erb"},
		linguist:   []string{"HTML+ERB"},
		grammar:    embeddedtemplate.Language,
		queries:    embeddedtemplate.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{"injections-erb.scm"},
	},
	{
		name:       "gitconfig",
		aliases:    []string{"git-config", "gitmodules"},
		filenames:  []string{".gitconfig", ".gitmodules"},
		linguist:   []string{"Git Config"},
		grammar:    gitconfig.Language,
		queries:    gitconfig.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "gitignore",
		aliases:    []string{"ignore", "dockerignore", "npmignore"},
		filenames:  []string{".gitignore", ".dockerignore", ".npmignore"},
		linguist:   []string{"Ignore List"},
		grammar:    gitignore.Language,
		queries:    gitignore.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "go",
		aliases:    []string{"golang", "golite"},
		extensions: []string{"go"},
		linguist:   []string{"Go"},
		grammar:    golite.Language,
		queries:    golite.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "graphql",
		aliases:    []string{"gql", "graphqllite"},
		extensions: []string{"graphql", "graphqls", "gql"},
		linguist:   []string{"GraphQL"},
		grammar:    graphqllite.Language,
		queries:    graphqllite.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "hcl",
		aliases:    []string{"terraform", "tf", "tfvars", "nomad"},
		extensions: []string{"hcl", "tf", "tfvars", "nomad"},
		linguist:   []string{"HCL"},
		grammar:    hcl.Language,
		queries:    hcl.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "html",
		aliases:    []string{"htm", "xhtml", "htmllite"},
		extensions: []string{"html", "htm", "xhtml"},
		linguist:   []string{"HTML"},
		grammar:    htmllite.Language,
		queries:    htmllite.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "ini",
		aliases:    []string{"cfg", "conf", "dosini"},
		extensions: []string{"ini", "cfg", "conf"},
		linguist:   []string{"INI"},
		grammar:    ini.Language,
		queries:    ini.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "java",
		aliases:    []string{"javalite"},
		extensions: []string{"java"},
		linguist:   []string{"Java"},
		grammar:    javalite.Language,
		queries:    javalite.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "javascript",
		aliases:      []string{"js", "jsx", "node", "mjs", "cjs", "javascriptlite"},
		extensions:   []string{"js", "mjs", "cjs", "jsx"},
		interpreters: []string{"node", "nodejs"},
		linguist:     []string{"JavaScript"},
		grammar:      javascriptlite.Language,
		queries:      javascriptlite.Queries,
		highlights:   []string{highlightsQuery},
		injections:   []string{injectionsQuery},
	},
	{
		name:       "json",
		aliases:    []string{"jsonc", "jsonl", "json5", "jsonlite"},
		extensions: []string{"json", "jsonc", "jsonl", "json5"},
		filenames:  []string{".prettierrc", ".babelrc", ".eslintrc"},
		linguist:   []string{"JSON", "JSON with Comments", "JSON5", "JSONLD"},
		grammar:    jsonlite.Language,
		queries:    jsonlite.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "kotlin",
		aliases:    []string{"kt", "kts"},
		extensions: []string{"kt", "kts"},
		linguist:   []string{"Kotlin"},
		grammar:    kotlin.Language,
		queries:    kotlin.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "lua",
		extensions:   []string{"lua"},
		interpreters: []string{"lua"},
		linguist:     []string{"Lua"},
		grammar:      lua.Language,
		queries:      lua.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "makefile",
		aliases:    []string{"make", "mk", "mak"},
		extensions: []string{"mk", "mak"},
		filenames:  []string{"Makefile", "makefile", "GNUmakefile"},
		linguist:   []string{"Makefile"},
		grammar:    makefile.Language,
		queries:    makefile.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "markdown",
		aliases:    []string{"md"},
		extensions: []string{"md", "markdown"},
		linguist:   []string{"Markdown"},
		grammar:    markdown.Language,
		queries:    markdown.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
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
		name:       "nginx",
		aliases:    []string{"nginxconf"},
		filenames:  []string{"nginx.conf"},
		linguist:   []string{"Nginx"},
		grammar:    nginx.Language,
		queries:    nginx.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "oracle",
		aliases:    []string{"plsql", "pl/sql"},
		extensions: []string{"pls", "pks", "pkb", "pck"},
		linguist:   []string{"PLSQL"},
		grammar:    oracle.Language,
		queries:    oracle.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:         "php",
		aliases:      []string{"phplite", "php_only", "phponly"},
		extensions:   []string{"php", "phtml"},
		interpreters: []string{"php"},
		linguist:     []string{"PHP"},
		grammar:      phplite.Language,
		queries:      phplite.Queries,
		highlights:   []string{highlightsQuery},
		injections:   []string{injectionsQuery},
	},
	{
		name:       "plpgsql",
		linguist:   []string{"PLpgSQL"},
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
		name:         "powershell",
		aliases:      []string{"ps1", "pwsh", "posh"},
		extensions:   []string{"ps1", "psm1", "psd1"},
		interpreters: []string{"pwsh"},
		linguist:     []string{"PowerShell"},
		grammar:      powershell.Language,
		queries:      powershell.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "protobuf",
		aliases:    []string{"proto"},
		extensions: []string{"proto"},
		linguist:   []string{"Protocol Buffer"},
		grammar:    protobuf.Language,
		queries:    protobuf.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "python",
		aliases:      []string{"py", "py3", "python3", "pythonlite"},
		extensions:   []string{"py", "pyi", "pyw"},
		interpreters: []string{"python", "python3", "python2"},
		linguist:     []string{"Python"},
		grammar:      pythonlite.Language,
		queries:      pythonlite.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:         "ruby",
		aliases:      []string{"rb", "rubylite"},
		extensions:   []string{"rb", "rake", "gemspec", "ru"},
		filenames:    []string{"Rakefile", "Gemfile", "Guardfile", "Vagrantfile"},
		interpreters: []string{"ruby"},
		linguist:     []string{"Ruby"},
		grammar:      rubylite.Language,
		queries:      rubylite.Queries,
		highlights:   []string{highlightsQuery},
		injections:   []string{injectionsQuery},
	},
	{
		name:       "rust",
		aliases:    []string{"rs", "rustlite"},
		extensions: []string{"rs"},
		linguist:   []string{"Rust"},
		grammar:    rustlite.Language,
		queries:    rustlite.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:         "shell",
		aliases:      []string{"sh", "bash", "zsh"},
		extensions:   []string{"sh", "bash", "zsh"},
		filenames:    []string{".bashrc", ".bash_profile", ".profile", ".zshrc", "PKGBUILD"},
		interpreters: []string{"bash", "sh", "zsh"},
		linguist:     []string{"Shell"},
		grammar:      shell.Language,
		queries:      shell.Queries,
		highlights:   []string{highlightsQuery},
	},
	{
		name:       "shellsession",
		aliases:    []string{"console", "shell-session", "sh-session"},
		extensions: []string{"sh-session"},
		linguist:   []string{"ShellSession"},
		grammar:    shellsession.Language,
		queries:    shellsession.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		// the grammar has no queries, so its text has no colors yet
		name:       "sparql",
		aliases:    []string{"rq"},
		extensions: []string{"sparql", "rq"},
		linguist:   []string{"SPARQL"},
		grammar:    sparql.Language,
		queries:    sparql.Queries,
	},
	{
		name:       "sql",
		extensions: []string{"sql"},
		linguist:   []string{"SQL"},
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
		linguist:   []string{"TSQL"},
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
		name:       "swift",
		extensions: []string{"swift"},
		linguist:   []string{"Swift"},
		grammar:    swift.Language,
		queries:    swift.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "toml",
		extensions: []string{"toml"},
		filenames:  []string{"Cargo.lock", "Gopkg.lock", "Pipfile", "poetry.lock", "uv.lock"},
		linguist:   []string{"TOML"},
		grammar:    toml.Language,
		queries:    toml.Queries,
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
		name:       "typescript",
		aliases:    []string{"ts", "mts", "cts", "tsx", "typescriptlite"},
		extensions: []string{"ts", "mts", "cts", "tsx"},
		linguist:   []string{"TypeScript", "TSX"},
		grammar:    typescriptlite.Language,
		queries:    typescriptlite.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "usql",
		grammar:    usql.Language,
		queries:    usql.Queries,
		highlights: []string{highlightsQuery},
		injections: []string{injectionsQuery},
	},
	{
		name:       "xml",
		aliases:    []string{"svg", "xsd", "xsl", "xslt", "plist", "rss"},
		extensions: []string{"xml", "svg", "xsd", "xsl", "xslt", "plist", "rss", "wsdl", "csproj"},
		linguist:   []string{"XML", "SVG", "XML Property List", "XSLT"},
		grammar:    xml.Language,
		queries:    xml.Queries,
		highlights: []string{highlightsQuery},
	},
	{
		name:       "yaml",
		aliases:    []string{"yml"},
		extensions: []string{"yaml", "yml"},
		filenames:  []string{".clang-format", ".clang-tidy"},
		linguist:   []string{"YAML"},
		grammar:    yaml.Language,
		queries:    yaml.Queries,
		highlights: []string{highlightsQuery},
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
// A name that is neither, such as a fence word of Markdown, finds the
// language of its name in Linguist, which the package fence gives (D146).
func findLanguage(name string) (*language, bool) {
	name = strings.ToLower(strings.TrimSpace(name))
	for _, l := range languages {
		if l.name == name || slices.Contains(l.aliases, name) {
			return l, true
		}
	}
	if lang, ok := fence.Lookup(name); ok {
		for _, l := range languages {
			if slices.Contains(l.linguist, lang) {
				return l, true
			}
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
