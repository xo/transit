package main

import (
	"fmt"

	"github.com/xo/transit/samples"
)

// sample returns the code sample of a language, from the package samples.
func sample(l *language) ([]byte, error) {
	src, ok := samples.Get(l.name)
	if !ok {
		return nil, fmt.Errorf("the language %s has no sample", l.name)
	}
	return src, nil
}
