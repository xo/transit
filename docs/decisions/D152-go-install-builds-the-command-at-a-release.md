# D152. go install builds the command at a release

Status: Decided, amends D49 and D149.

The `go.mod` of each module of the repository has a `replace` directive for
each module of the repository that it requires (D49), so that a build in the
repository uses the folders. `go install` refuses a main module that has a
`replace` directive, so `go install github.com/xo/transit/cmd/transit@v0.8.0`
does not work. Question 116 asked whether it must work.

The maintainer decided on 2026-12-05 that `go install` builds the command at
the tag of each release, and that the release drops the `replace` directives
of `cmd/transit`:

1. On `main`, the `go.mod` of `cmd/transit` keeps its `replace` block, as
   each module does, and `./gen.sh -m` writes it. CI checks it.
2. A release tags every other module first. When the proxy serves them,
   `./gen.sh -i VERSION` drops the `replace` block of `cmd/transit` and runs
   `go mod tidy` with no workspace, which writes the `go.sum` of the
   published modules. The release commits `cmd/transit/go.mod` and
   `cmd/transit/go.sum` on a commit whose parent is the release commit, tags
   it `cmd/transit/VERSION`, and pushes only the tag. No branch holds that
   commit.
3. The workflow `Test` runs on a push to a branch and on a pull request, not
   on a push of a tag, because the commit of the tag `cmd/transit/VERSION`
   has no `replace` block, and the check of `./gen.sh -m` fails on it.
4. The tag `cmd/transit/v0.8.0` names a commit with a `replace` block, and the
   proxy keeps it, so `go install` works from `v0.8.1` on.

The workflow `Release` builds the archives of the command from the release
commit, in the repository, so it does not need that commit.
