//go:build !windows

package main

import "io"

// enableEscapes does nothing outside Windows, because each terminal there
// reads the escapes.
func enableEscapes(io.Writer) {}
