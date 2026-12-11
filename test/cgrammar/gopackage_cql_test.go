package cgrammar

import "github.com/xo/transit/grammars/cql"

func init() {
	goPackages = append(goPackages, goPackage{"cql", cql.Language})
}
