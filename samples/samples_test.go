package samples

import (
	"bytes"
	"slices"
	"testing"
)

// TestSamples makes sure that each sample reads by its name, is not empty
// and ends with a newline.
func TestSamples(t *testing.T) {
	names := Names()
	if len(names) == 0 || !slices.IsSorted(names) {
		t.Fatalf("Names() = %q", names)
	}
	for _, name := range names {
		src, ok := Get(name)
		if !ok || len(bytes.TrimSpace(src)) == 0 || !bytes.HasSuffix(src, []byte("\n")) {
			t.Errorf("the sample %s does not read, is empty or has no newline at its end", name)
		}
	}
	for _, name := range []string{"", "nope", "../samples", "go.txt"} {
		if _, ok := Get(name); ok {
			t.Errorf("Get(%q) found a sample", name)
		}
	}
}
