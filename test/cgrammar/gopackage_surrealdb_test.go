package cgrammar

import "github.com/xo/transit/grammars/surrealdb"

func init() {
	goPackages = append(goPackages, goPackage{"surrealql", surrealdb.Language})
}
