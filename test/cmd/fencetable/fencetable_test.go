package main

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"
)

// TestCommittedTable runs the command on the files of Linguist at
// linguistCommit in the cache folder of the user, and makes sure that it
// writes the committed files of the package fence, byte for byte. It skips
// when the cache does not hold the files. Run the command once to download
// them.
func TestCommittedTable(t *testing.T) {
	src, err := cacheFolder(linguistCommit)
	if err != nil {
		t.Skip(err)
	}
	for _, rel := range []string{languagesPath, popularPath, licensePath} {
		if _, err := os.Stat(filepath.Join(src, filepath.Base(rel))); err != nil {
			t.Skipf("the files of Linguist are not in the cache: %v. Run: cd test && go run ./cmd/fencetable", err)
		}
	}
	root, err := repoRoot()
	if err != nil {
		t.Fatal(err)
	}
	files, _, err := generate(src, linguistCommit)
	if err != nil {
		t.Fatal(err)
	}
	for rel, b := range files {
		got, err := os.ReadFile(filepath.Join(root, "fence", filepath.FromSlash(rel)))
		if err != nil {
			t.Errorf("expected the committed file fence/%s, got: %v", rel, err)
			continue
		}
		if !bytes.Equal(got, b) {
			t.Errorf("fence/%s: expected the output of the command, got other bytes. Run: cd test && go run ./cmd/fencetable", rel)
		}
	}
}
