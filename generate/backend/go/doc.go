// Package golang is the Go backend of the transit generator (D8). It writes
// the Go package of a grammar from the tables that package generate builds:
// parser.go, which holds the tables of the grammar, and grammar_test.go,
// which holds the tests of the package. docs/GRAMMAR.md describes the
// package, and docs/API.md lists what it exports.
//
// The lexer is data: a table of character ranges for each lex state, which
// abi.LexTable runs (D74). The tables are the tables that the C backend
// writes to parser.c, with the same numbers. parser.go holds the names and
// the metadata of the symbols and the fields as Go literals, and the other
// tables as one string that abi.Pack compresses and Language unpacks once
// (D154).
//
// Backend implements generate.Backend. Package and PackageInDirectory write
// the whole package. The folder of the package is generate/backend/go, and
// the name of the package is golang, because go is a keyword (D26).
package golang
