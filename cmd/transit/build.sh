#!/bin/bash
# build.sh builds the command transit for one platform, and packs it with
# the license files of each package in it, as the build scripts of
# kenshaw/iv, xo/usql and xo/zuzu do (D149, D166). The command is pure Go,
# so one machine builds it for each platform.
#
#   ./build.sh [-v VERSION] [-o OS] [-a ARCH] [-f] [-n] [-i] [-b] [-x] [-r]
#
#   -v VERSION  the version, such as v0.7.12 (default: 0.0.0-dev)
#   -o OS       the GOOS to build for (default: the GOOS of go env)
#   -a ARCH     the GOARCH to build for (default: the GOARCH of go env)
#   -f          overwrite an archive that exists
#   -n          do not check the version that the binary reports
#   -i          go install the command, and do not pack it
#   -b          build only, and do not pack
#   -x          show the commands of go build
#   -r          take the version of the latest tag
#
# The archive is build/OS/ARCH/VERSION/transit-VERSION-OS-ARCH.tar.bz2, or
# .zip for windows. It holds the binary transit, the LICENSE of transit, and
# the folder licenses, with the license files of each package in the binary
# under its import path: the grammars, the styles of chroma and Pygments, the
# table of Linguist, and the modules that transit imports.

set -e

SRC=$(realpath "$(cd -P "$(dirname "${BASH_SOURCE[0]}")" && pwd)")
ROOT=$(realpath "$SRC/../..")

NAME=transit
VER=
FORCE=0
CHECK=1
INSTALL=0
BUILDONLY=0
VERBOSE=false
LDNAME=main.name
LDVERSION=main.version
PLATFORM=$(go env GOOS)
ARCH=$(go env GOARCH)
HOSTPLATFORM=$PLATFORM
HOSTARCH=$ARCH

latest_tag() {
  git -C "$ROOT" tag -l | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+(\.[0-9]+)?$' | sort -r -V | head -1 || :
}

OPTIND=1
while getopts "v:o:a:fnibxr" opt; do
case "$opt" in
  v) VER=$OPTARG ;;
  o) PLATFORM=$OPTARG ;;
  a) ARCH=$OPTARG ;;
  f) FORCE=1 ;;
  n) CHECK=0 ;;
  i) INSTALL=1 ;;
  b) BUILDONLY=1 ;;
  x) VERBOSE=true ;;
  r) VER=$(latest_tag) ;;
  *) exit 2 ;;
esac
done

# with no version, or the version master, build a version for development
if [[ "$VER" = "" || "$VER" == "master" || "$VER" == "main" ]]; then
  VER=0.0.0-dev
  FORCE=1
fi

VER="${VER#v}"

BUILD=$SRC/build
DIR=$BUILD/$PLATFORM/$ARCH/$VER

TAR=tar
EXT=tar.bz2
BIN=$DIR/$NAME

case $PLATFORM in
  windows)
    EXT=zip
    BIN=$BIN.exe
  ;;
  darwin)
    if [[ "$HOSTPLATFORM" == "darwin" ]]; then
      TAR=gtar
    fi
  ;;
esac
OUT=$DIR/$NAME-$VER-$PLATFORM-$ARCH.$EXT

LDFLAGS=(
  -s
  -w
  -X $LDNAME=$NAME
  -X $LDVERSION=$VER
)

# do not overwrite an archive
if [[ -e $OUT && "$FORCE" != "1" && "$INSTALL" == "0" ]]; then
  echo "ERROR: $OUT exists and FORCE != 1 (try $0 -f)"
  exit 1
fi

LDFLAGS="${LDFLAGS[@]}"

echo "APP:         $NAME/${VER} ($PLATFORM/$ARCH)"
echo "LDFLAGS:     $LDFLAGS"

pushd "$SRC" &> /dev/null

if [ -f "$OUT" ]; then
  echo "REMOVING:    $OUT"
  rm -rf "$OUT"
fi
mkdir -p "$DIR"
echo "BUILDING:    $BIN"

VERB=build
OUTPUT="-o $BIN"
if [ "$INSTALL" = "1" ]; then
  VERB=install OUTPUT=""
elif [ "$BUILDONLY" = "1" ]; then
  OUTPUT=""
fi
(set -x;
  CGO_ENABLED=0 \
  GOOS=$PLATFORM \
  GOARCH=$ARCH \
  go $VERB \
    -v=$VERBOSE \
    -x=$VERBOSE \
    -ldflags="$LDFLAGS" \
    -trimpath \
    $OUTPUT
)

if [[ "$INSTALL" == "1" || "$BUILDONLY" == "1" ]]; then
  exit
fi

if [[ "$PLATFORM" != "windows" ]]; then
  chmod +x "$BIN"
fi

# check the version that the binary reports, when this machine runs it
if [[ "$CHECK" == "1" ]]; then
  if [[ "$PLATFORM" == "$HOSTPLATFORM" && "$ARCH" == "$HOSTARCH" ]]; then
    BUILT_VER=$("$BIN" --version)
    if [ "$BUILT_VER" != "$NAME $VER" ]; then
      echo -e "\n\nERROR: expected $NAME --version to report '$NAME $VER', got: '$BUILT_VER'"
      exit 1
    fi
    echo "REPORTED:    $BUILT_VER"
  else
    echo "REPORTED:    (not checked, the binary is for $PLATFORM/$ARCH)"
  fi
fi

# the license files of each package in the binary, under the import path of
# the package: the files in the folder of the package, and the folder
# licenses of a package that embeds data, such as
# styles/licenses/chroma/COPYING and fence/licenses/linguist/LICENSE. find
# looks no deeper in a folder, because the folder of the root package is the
# folder of the repository
LICENSES=$DIR/licenses
if [ -d "$LICENSES" ]; then
  rm -r "$LICENSES"
fi
CGO_ENABLED=0 GOOS=$PLATFORM GOARCH=$ARCH \
  go list -deps -f '{{if not .Standard}}{{.ImportPath}} {{.Dir}} {{.Module.Dir}}{{end}}' . \
  |while read -r PKG PKGDIR MODDIR; do
    # each folder from the package up to its module, because a license can
    # be in a folder above the package, such as the license of regex-syntax
    # in generate/internal/regexsyntax, above its packages ast and hir
    while :; do
      {
        find "$PKGDIR" -maxdepth 1 -type f \( -name 'LICENSE*' -o -name 'COPYING*' -o -name 'NOTICE*' \)
        if [ -d "$PKGDIR/licenses" ]; then
          find "$PKGDIR/licenses" -type f
        fi
      } \
        |while read -r FILE; do
          REL=${FILE#"$PKGDIR"/}
          mkdir -p "$LICENSES/$PKG/$(dirname "$REL")"
          # cat, and not cp, because a file of the module cache is read
          # only, and cp keeps its mode, so that a second copy cannot write
          # it
          cat "$FILE" > "$LICENSES/$PKG/$REL"
        done
      if [[ "$PKGDIR" == "$MODDIR" || "$PKG" != */* ]]; then
        break
      fi
      PKGDIR=$(dirname "$PKGDIR") PKG=$(dirname "$PKG")
    done
  done

# pack
cp "$ROOT/LICENSE" "$DIR"
case $EXT in
  tar.bz2) $TAR -C "$DIR" -cjf "$OUT" "$(basename "$BIN")" LICENSE licenses ;;
  zip) (cd "$DIR" && zip -qr "$OUT" "$(basename "$BIN")" LICENSE licenses) ;;
esac

echo "PACKED:      $OUT ($(du -sh "$OUT" | awk '{print $1}'))"

case $EXT in
  tar.bz2) (set -x; $TAR -jtf "$OUT" | head -20) ;;
  zip)     (set -x; unzip -l "$OUT" | head -20) ;;
esac

(set -x;
  sha256sum "$OUT"
)

popd &> /dev/null
