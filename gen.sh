#!/bin/sh
# gen.sh writes the files of the repository that a script makes.
#
#   ./gen.sh -m            write the replace block of each go.mod (D49)
#   ./gen.sh -r VERSION    make each go.mod require VERSION of each module of
#                          the repository that it requires, for a release
#   ./gen.sh -i VERSION    drop the replace block of cmd/transit, and write its
#                          go.sum from the published modules of VERSION, so
#                          that go install works at the tag of a release (D152)
#
# A module of this repository that requires another module of this
# repository gets a replace directive that points at the folder of that
# module, and a replace directive of a module that it no longer requires is
# dropped. CI runs ./gen.sh -m and fails when it changes a file.
set -eu

root=$(cd "$(dirname "$0")" && pwd)

usage() {
  echo "usage: $0 -m | -r VERSION | -i VERSION" >&2
  exit 2
}

# modules prints the folder and the path of each module of the repository,
# one module on each line, in byte order. The order of the replace
# directives follows it, so it must not depend on the locale.
modules() {
  find "$root" -name go.mod \
    -not -path "$root/tree-sitter/*" \
    -not -path "$root/.claude/*" \
    -not -path "$root/.git/*" | LC_ALL=C sort | while read -r gomod; do
    dir=$(dirname "$gomod")
    path=$(awk '$1 == "module" { print $2; exit }' "$gomod")
    echo "$dir $path"
  done
}

# requires prints the module paths that a go.mod requires.
requires() {
  (cd "$(dirname "$1")" && go mod edit -json) |
    awk '/"Require":/ { r = 1 } r && /"Path":/ { gsub(/[",]/, "", $2); print $2 } r && /^\t\]/ { r = 0 }'
}

# replaces prints the old module paths of the replace directives of a go.mod.
replaces() {
  (cd "$(dirname "$1")" && go mod edit -json) |
    awk '/"Replace":/ { r = 1 } r && /"Old":/ { o = 1 } r && o && /"Path":/ { gsub(/[",]/, "", $2); print $2; o = 0 } r && /^\t\]/ { r = 0 }'
}

replaceBlocks() {
  list=$(modules)
  echo "$list" | while read -r dir path; do
    gomod="$dir/go.mod"
    req=$(requires "$gomod")
    # drop each replace of a local module, then add the ones it needs
    for old in $(replaces "$gomod"); do
      if echo "$list" | awk -v p="$old" '$2 == p { found = 1 } END { exit !found }'; then
        (cd "$dir" && go mod edit -dropreplace="$old")
      fi
    done
    echo "$list" | while read -r otherDir otherPath; do
      if [ "$otherPath" = "$path" ]; then
        continue
      fi
      if echo "$req" | grep -qx "$otherPath"; then
        rel=$(realpath --relative-to="$dir" "$otherDir")
        case $rel in
          .*) ;;
          *) rel="./$rel" ;;
        esac
        (cd "$dir" && go mod edit -replace="$otherPath=$rel")
      fi
    done
  done
}

# requireVersion makes each go.mod require the version $1 of each module of
# the repository that it requires. The replace blocks stay, so a build in the
# repository still uses the folders.
requireVersion() {
  list=$(modules)
  echo "$list" | while read -r dir path; do
    req=$(requires "$dir/go.mod")
    echo "$list" | while read -r otherDir otherPath; do
      if [ "$otherPath" != "$path" ] && echo "$req" | grep -qx "$otherPath"; then
        (cd "$dir" && go mod edit -require="$otherPath@$1")
      fi
    done
  done
}

# installable makes cmd/transit build with go install at the version $1: it
# drops each replace directive of a module of the repository, and writes
# go.sum from the module proxy. Every other module of the repository must
# have the tag of $1 on the proxy already. The release commits the result on
# a commit of its own, which only the tag cmd/transit/$1 names (D152).
installable() {
  dir="$root/cmd/transit"
  for old in $(replaces "$dir/go.mod"); do
    (cd "$dir" && go mod edit -dropreplace="$old")
  done
  for path in $(requires "$dir/go.mod"); do
    case $path in
      github.com/xo/transit|github.com/xo/transit/*)
        (cd "$dir" && go mod edit -require="$path@$1") ;;
    esac
  done
  (cd "$dir" && GOWORK=off GOFLAGS=-mod=mod go mod tidy)
}

case $# in
  1) [ "$1" = -m ] || usage
     replaceBlocks ;;
  2) case $1 in
       -r) requireVersion "$2" ;;
       -i) installable "$2" ;;
       *) usage ;;
     esac ;;
  *) usage ;;
esac
