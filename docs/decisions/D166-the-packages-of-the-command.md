# D166. The packages of the command

Status: Decided, amends D149.

The maintainer asked on 2026-12-19 for packages of the command `transit`
for apt, rpm and Homebrew. The workflows follow those of xo/usql and xo/zuzu
(zuzu D65). The other programs of xo share the apt and rpm repositories at
apt.xoxo.sh and rpm.xoxo.sh. The maintainer approved a design for that with
zuzu, and transit uses it.

1. `cmd/transit/build.sh` packs the folder `licenses` in each archive, next
   to the binary and `LICENSE`. The folder holds the license files of each
   package in the binary, under the import path of the package. The script
   looks in the folder of each package and in each folder above it, up to
   the folder of its module. It also takes the folder `licenses` of a
   package, such as the licenses of the styles of chroma and Pygments in
   `styles/licenses` and of Linguist in `fence/licenses`. v0.13.0 is the
   first release whose archives hold the folder.
2. `.github/workflows/apt.yml` builds a deb package of each Linux archive of
   the last 3 releases, for amd64 and arm64, with nFPM and
   `.github/apt/nfpm.yaml`. transit owns the folder `pool/main/t/transit`
   of the bucket. A run writes and deletes files in that folder only. It
   reads the packages of the other programs from the bucket, and writes the
   index of the whole pool, signed with the key of the repositories.
3. `.github/workflows/rpm.yml` builds an rpm package of the same archives,
   with `.github/rpm/nfpm.yaml`, and signs it. A run writes and deletes only
   the files whose names start with `transit-` and a digit. It writes the
   index of every package in the bucket, and it deletes no file of the
   index. Its check looks for the package in the index, so a run of another
   program that misses the package makes the next run publish again.
4. `.github/workflows/homebrew.yml` rewrites the lines `url` and `sha256` of
   `Formula/transit.rb` in the tap xo/homebrew-xo, with the secret
   `HOMEBREW_TOKEN`. The formula builds `cmd/transit` from the source
   archive of the tag. Its `go.mod` replaces each module of the repository
   with its folder in the archive, as a release build does.
5. The three workflows run every 12 hours, at the minutes 39, 49 and 59, and
   not on the release event. A run that finds its repository current
   changes nothing. The other programs of xo run at other minutes.
6. The apt and rpm workflows check that the binary reports the version of
   the release. They skip a release before v0.13.0.

The maintainers add the secrets that the workflows read to the repository:
`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`,
`R2_RPM_ACCESS_KEY_ID`, `R2_RPM_SECRET_ACCESS_KEY`, `R2_RPM_BUCKET`,
`APT_GPG_PRIVATE_KEY`, `APT_GPG_PASSPHRASE` and `HOMEBREW_TOKEN`. The tap
must hold `Formula/transit.rb` before the Homebrew workflow first runs.
