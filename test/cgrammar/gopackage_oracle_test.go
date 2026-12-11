package cgrammar

import "github.com/xo/transit/grammars/oracle"

func init() {
	goPackages = append(goPackages, goPackage{"oracle", oracle.Language})
}
