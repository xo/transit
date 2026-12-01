# D15. No Go package is added without the maintainers

Status: Decided, amended by D32, D65 and D149.

The maintainer decided on 2026-09-29 that no Go package from outside this
repository is added without the approval of the maintainers, as in the other
`xo` repositories. This holds for a package that only a test imports, and for
a package in the test module (D12).

On 2026-09-29, the maintainer approved one package: chroma, for tests (D14). The
root module requires nothing (D11).
