package grammartest

import (
	"errors"
	"os"
	"os/exec"
	"strings"
	"testing"
)

// This file ports the tests of TestRunner in crates/cli/src/test.rs. They
// run the corpus test in a process of its own, with TestFailingHelper, and
// read its output in place of the summary of upstream.

// runCorpusHelper runs the corpus test of tinyGrammar on the corpus file
// main.txt, in a process of its own, and returns its output and whether it
// passed.
func runCorpusHelper(t *testing.T, main string) (string, bool) {
	t.Helper()
	dir := t.TempDir()
	writeFiles(t, dir, map[string]string{"testdata/corpus/main.txt": main})
	cmd := exec.CommandContext(t.Context(), os.Args[0], "-test.run=^TestFailingHelper$", "-test.v", "-test.count=1")
	cmd.Env = append(os.Environ(), failingHelperEnv+"="+dir)
	out, err := cmd.CombinedOutput()
	var exitErr *exec.ExitError
	if err != nil && !errors.As(err, &exitErr) {
		t.Fatal(err)
	}
	return string(out), err == nil
}

// TestRunTestsFailFastWithErrorAttribute is
// run_tests_fail_fast_with_error_attribute. A passing test with :error and
// :fail-fast does not stop the run.
func TestRunTestsFailFastWithErrorAttribute(t *testing.T) {
	t.Parallel()
	out, pass := runCorpusHelper(t, `===
Test 1
:error
:fail-fast
===
1
---

===
Test 2
:error
:fail-fast
===
a
---

===
Test 3
===
a
---
(source (word))
`)
	if pass {
		t.Errorf("the corpus test passes, want a failure:\n%s", out)
	}
	for _, c := range []struct {
		text string
		want bool
	}{
		// This test passes, so it does not stop the run
		{"--- PASS: TestFailingHelper/main/Test_1", true},
		// This test fails, and is marked with fail-fast
		{"--- FAIL: TestFailingHelper/main/Test_2", true},
		// This test never runs because of the previous failure
		{"TestFailingHelper/main/Test_3", false},
	} {
		if strings.Contains(out, c.text) != c.want {
			t.Errorf("the output holds %q is %t, want %t:\n%s", c.text, !c.want, c.want, out)
		}
	}
}
