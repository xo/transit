# D149. cmd/transit is a syntax highlighter

Status: Decided, amends D15, D26 and D41, amended by D152, D157, D166, D168, D171 and D172.

D41 made `cmd/transit` a command with the subcommands `generate`, `test`,
`parse` and `query`. Only `generate` was written. On 2026-12-02, the
maintainer asked for a command that highlights the syntax of a text with
any of the styles of transit, as `bat` and `pygmentize` do.

The maintainer decided on 2026-12-02:

1. `cmd/transit` is a syntax highlighter. It holds every grammar package of
   the repository, and each one has a short code sample, so that a person
   sees a language in a style with no file. The command writes to a
   terminal by default, or an HTML page or an SVG image.
2. `cmd/transit` is a module of its own, `github.com/xo/transit/cmd/transit`,
   with its own `go.mod`. The root module no longer holds a command.
3. The command reads its command line with `github.com/xo/ox`. This is the
   first Go package from outside the repository that the maintainers approve
   (D15). Only the module `cmd/transit` imports it. The root module still
   imports only the Go standard library (D11).
4. Each release attaches the binaries of the command, which
   `cmd/transit/build.sh` builds, in the way that `kenshaw/iv` and `xo/usql`
   build theirs.

The shape of the command came from a discussion with two flagship models,
GPT-6 Astra and Gemini 3.1 Pro, on 2026-12-02. Both of them gave the same
main points:

1. Highlighting is what the command does with no subcommand:
   `transit main.go`. The names of the subcommands are reserved. A file with
   the name of a subcommand comes after `--`, as in `transit -- generate`.
2. With no file, or with the file `-`, the command reads the standard input.
   `--filename` gives the name that finds the language of that text.
3. The language comes from `--lang`, then from the name of the file, then
   from its extension, then from a `#!` line. A text of a language that the
   command does not have comes out as plain text, with no error. A language
   or a style that the command line names and that does not exist is an
   error.
4. `--color` is `auto`, `always` or `never`. With `auto`, the command writes
   colors only to a terminal, and not when `NO_COLOR` is set or `TERM` is
   `dumb`. `--color-depth` gives the depth, or the command finds it from
   `COLORTERM` and `TERM`.
5. The background of a style is off by default, because it does not match
   the background of most terminals. `--background` turns it on.
6. A control character of the text comes out in the caret form, such as
   `^[`, so that a file cannot drive the terminal.
7. The output is a terminal or an HTML page. SVG comes later.

On the same day, the maintainer changed four parts of this shape:

1. The command also writes an SVG image, with `--format svg`. It draws one
   tile for each file, or for each sample and style of `preview`, in a grid
   of `--columns` columns, and a red line marks a parse error. The command
   `test/cmd/stylesvg` drew such images before, and the command replaces it.
   The command draws the images in `docs/images/` now.
2. The code samples are in the package `github.com/xo/transit/samples` of
   the root module, which imports only the standard library. The command
   reads them from there.
3. The default style is `onedark`, as in usql and hail.
4. `preview` takes `--styles`, a list of styles separated by commas.

Later on the same day, the maintainer asked for a config file, as hail and
usql have one. The command reads `config.yaml` in the folder `transit` of the
config folder of the user, which `os.UserConfigDir` gives, such as
`~/.config/transit/config.yaml`, as hail does. `ox.ConfigFiles` reads it,
and the blank import of `github.com/xo/ox/yaml` gives the format YAML. That
module requires `github.com/goccy/go-yaml`, so the module `cmd/transit` also
builds that package, as hail and usql do. Each key of the file is the name of
a flag, and a key of a subcommand is under its name:

```yaml
style: github
line-numbers: true
color-depth: "256"
preview:
  styles: [onedark, github]
```

The command line and `$TRANSIT_STYLE` win over the file, and the file wins
over the defaults. A file that does not exist gives the defaults.

As usql does, the command reads `config.yml` when `config.yaml` does not
exist, and `--config FILE`, or else `$TRANSIT_CONFIG`, names another file,
which must exist. usql reads its file in sections of its own settings. The
file of transit holds the keys of `ox`, one for each flag, as the file of
hail does. A path of a
style file that starts with `~/` is in the home folder of the user.

With `--background`, a tab comes out as spaces up to the next stop of 8
columns, because a terminal paints no cell for a tab.

This is the shape of the command:

```text
transit [flags] [FILE...]          highlight the files, or the standard input
transit preview [flags] [LANGUAGE...]
                                   highlight the code sample of each language,
                                   in one style, or in each style with
                                   --all-styles
transit languages                  list the languages
transit styles                     list the styles
transit generate [flags] [GRAMMAR] run the generator (D41)
```

The flags are `-l, --lang`, `--filename`, `-s, --style`, `-f, --format`,
`--columns`, `--color`, `--color-depth`, `-n, --line-numbers` and
`-b, --background`.
`--style` also takes the path of a style file, and `$TRANSIT_STYLE` gives the
style when the flag does not. The default style is `onedark`.

The highlight of a text comes from the highlight query of each layer of the
package `inject`. A deeper layer paints over the layer around it. In one
layer, the innermost capture wins, as in the highlight test (D80).

A text of more than 16 MB comes out as plain text, with a warning, because a
parser holds the whole tree of a text in memory.

The grammar `embedded_template` gives two languages, `erb` and `ejs`, one for
each injection query that its `tree-sitter.json` names. The grammar of
`sparql` has no highlight query, so its text has no colors yet.

The subcommands `test`, `parse` and `query` of D41 are still to come, as
subcommands of the same command.
