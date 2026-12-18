// Command fencetable writes the table of the package
// github.com/xo/transit/fence, which maps the word of a fenced code block of
// Markdown to the name of a language (D146).
//
// It reads lib/linguist/languages.yml and lib/linguist/popular.yml of
// github.com/github-linguist/linguist at the commit linguistCommit, and it
// writes fence/table.go. It copies the license of Linguist, which is the MIT
// license, to fence/licenses/linguist/LICENSE.
//
// Each language of languages.yml is in the table, also a language with the
// tm_scope none, which GitHub does not highlight. A language claims its
// default alias, which is its name in lowercase with a dash for each space,
// its aliases, and its extensions without the dot. When more than one
// language claims a word, these rules settle it, in this order:
//
//  1. A name or an alias wins over an extension, and the first extension of
//     a language wins over its other extensions.
//  2. A language with a tm_scope that is not none wins over a language with
//     the tm_scope none.
//  3. A language of popular.yml wins over a language that is not in it.
//
// If more than one language is left, the word is not in the table, because
// only the content of a file can settle it. Two languages with the same
// alias are an error, because Linguist does not allow them.
//
// Run it from the test module:
//
//	cd test && go run ./cmd/fencetable
//
// It downloads the three files of the commit from raw.githubusercontent.com
// into transit/linguist/<commit> in the cache folder of the user, and it
// reads them from there when they are already there. The flag -v prints
// each word that more than one language claims. The test of the command
// reads the same files, and it skips when they are not there.
package main

import (
	"context"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"time"
)

// linguistCommit is the commit of github.com/github-linguist/linguist whose
// languages.yml and popular.yml the table comes from.
const linguistCommit = "ebda35ed17a8c60935e25f0a9845507b1417e479"

// The paths of the files of Linguist that the command reads.
const (
	languagesPath = "lib/linguist/languages.yml"
	popularPath   = "lib/linguist/popular.yml"
	licensePath   = "LICENSE"
)

func main() {
	os.Exit(mainCode())
}

// mainCode runs the command and returns the exit code.
func mainCode() int {
	commit := flag.String("commit", linguistCommit, "the commit of Linguist")
	src := flag.String("src", "", "the folder that holds languages.yml, popular.yml and LICENSE of Linguist (default: the folder of the commit in the cache folder of the user, downloaded when it is missing)")
	out := flag.String("out", "", "the folder of the package fence (default: fence of the repository)")
	verbose := flag.Bool("v", false, "print each word that more than one language claims, and the language that wins")
	flag.Parse()
	if err := run(context.Background(), os.Stdout, *commit, *src, *out, *verbose); err != nil {
		fmt.Fprintln(os.Stderr, "fencetable:", err)
		return 1
	}
	return 0
}

// run finds the folders that the flags leave empty, writes the table and
// the license, and writes its progress to w.
func run(ctx context.Context, w io.Writer, commit, src, out string, verbose bool) error {
	if out == "" {
		root, err := repoRoot()
		if err != nil {
			return err
		}
		out = filepath.Join(root, "fence")
	}
	if src == "" {
		var err error
		if src, err = cacheFolder(commit); err != nil {
			return err
		}
		if err := download(ctx, w, commit, src); err != nil {
			return err
		}
	}
	files, report, err := generate(src, commit)
	if err != nil {
		return err
	}
	if verbose {
		for _, line := range report {
			_, _ = fmt.Fprintln(w, line)
		}
	}
	for _, rel := range []string{"table.go", "licenses/linguist/LICENSE"} {
		path := filepath.Join(out, filepath.FromSlash(rel))
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			return fmt.Errorf("making the folder of %s: %w", rel, err)
		}
		if err := os.WriteFile(path, files[rel], 0o644); err != nil {
			return fmt.Errorf("writing %s: %w", rel, err)
		}
		_, _ = fmt.Fprintf(w, "wrote %s, %d bytes\n", path, len(files[rel]))
	}
	return nil
}

// generate reads the files of Linguist in src, and returns the files of
// the package fence by their path in the package. It returns too a line for
// each word that more than one language claims.
func generate(src, commit string) (map[string][]byte, []string, error) {
	b, err := os.ReadFile(filepath.Join(src, filepath.Base(languagesPath)))
	if err != nil {
		return nil, nil, fmt.Errorf("reading languages.yml: %w", err)
	}
	p, err := os.ReadFile(filepath.Join(src, filepath.Base(popularPath)))
	if err != nil {
		return nil, nil, fmt.Errorf("reading popular.yml: %w", err)
	}
	license, err := os.ReadFile(filepath.Join(src, licensePath))
	if err != nil {
		return nil, nil, fmt.Errorf("reading the license of Linguist: %w", err)
	}
	langs, err := parse(b)
	if err != nil {
		return nil, nil, fmt.Errorf("parsing languages.yml: %w", err)
	}
	popular, err := parsePopular(p)
	if err != nil {
		return nil, nil, fmt.Errorf("parsing popular.yml: %w", err)
	}
	entries, conflicts, err := build(langs, popular)
	if err != nil {
		return nil, nil, err
	}
	table, err := render(commit, langs, entries)
	if err != nil {
		return nil, nil, err
	}
	files := map[string][]byte{
		"table.go":                  table,
		"licenses/linguist/LICENSE": license,
	}
	report := append([]string{fmt.Sprintf("%d languages, %d words", len(langs), len(entries))}, conflicts...)
	return files, report, nil
}

// cacheFolder returns the folder of the files of Linguist at the commit, in
// the cache folder of the user.
func cacheFolder(commit string) (string, error) {
	dir, err := os.UserCacheDir()
	if err != nil {
		return "", fmt.Errorf("finding the cache folder: %w", err)
	}
	return filepath.Join(dir, "transit", "linguist", commit), nil
}

// download downloads each file of Linguist at the commit into dir, when dir
// does not hold it yet.
func download(ctx context.Context, w io.Writer, commit, dir string) error {
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return fmt.Errorf("making the cache folder of Linguist: %w", err)
	}
	client := &http.Client{Timeout: time.Minute}
	for _, rel := range []string{languagesPath, popularPath, licensePath} {
		path := filepath.Join(dir, filepath.Base(rel))
		if _, err := os.Stat(path); err == nil {
			continue
		}
		url := "https://raw.githubusercontent.com/github-linguist/linguist/" + commit + "/" + rel
		b, err := fetch(ctx, client, url)
		if err != nil {
			return err
		}
		if err := os.WriteFile(path, b, 0o644); err != nil {
			return fmt.Errorf("writing %s: %w", path, err)
		}
		_, _ = fmt.Fprintf(w, "downloaded %s\n", url)
	}
	return nil
}

// fetch returns the body of the URL.
func fetch(ctx context.Context, client *http.Client, url string) ([]byte, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, fmt.Errorf("making the request for %s: %w", url, err)
	}
	res, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("downloading %s: %w", url, err)
	}
	defer func() { _ = res.Body.Close() }()
	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("downloading %s: status %s", url, res.Status)
	}
	b, err := io.ReadAll(res.Body)
	if err != nil {
		return nil, fmt.Errorf("reading %s: %w", url, err)
	}
	return b, nil
}

// repoRoot returns the root of the transit repository, which holds the test
// module in test/.
func repoRoot() (string, error) {
	dir, err := os.Getwd()
	if err != nil {
		return "", fmt.Errorf("finding the working folder: %w", err)
	}
	for {
		if _, err := os.Stat(filepath.Join(dir, "test", "go.mod")); err == nil {
			if _, err := os.Stat(filepath.Join(dir, "docs", "UPSTREAM.md")); err == nil {
				return dir, nil
			}
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			return "", fmt.Errorf("finding the root of the transit repository from %s: %w", dir, fs.ErrNotExist)
		}
		dir = parent
	}
}
