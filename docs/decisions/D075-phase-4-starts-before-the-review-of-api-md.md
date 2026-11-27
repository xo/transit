# D75. Phase 4 starts before the review of API.md

Status: Decided.

The plan says that the target API of phase 1, in `docs/API.md`, is the design
of what the Go backend writes, and phase 1 ends when the maintainers accept it.
The maintainer decided on 2026-09-30 that phase 4 starts before that. The Go
backend and the ports of the scanners follow `docs/API.md` as it stands. The
maintainer reviews it at the same time, and each change that the review brings
goes into the backend before the first grammar module is tagged (D43).
