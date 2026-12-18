# D161. The memory of the generator

Status: Decided, amends D73.

D73 says that the generator takes 1 minute 58 seconds and 10.9 GB of memory
for the grammar `postgres` of `gmr/tree-sitter-postgres`. On 2026-12-19,
before any change, it took 12 to 14 seconds and 1.1 to 1.2 GB. The upstream
performance changes that phase 6 ported made that cut.

The maintainer asked on 2026-12-19 to cut the memory where the port uses more
than upstream. The parse table builder now keeps each item set once, as
upstream does, and finds a state by a hash of its item set. It reuses the
memory of its closures, of its successor sets and of its action lists. The
golden files of every grammar stay the same.

These are the measurements of 2026-12-19, for the whole generator with the C
backend at ABI 15:

| | Peak resident memory | Allocated in total | Time |
| --- | --- | --- | --- |
| Before | 1.12 to 1.22 GB | 10.4 GB | 12.3 to 13.5 s |
| After | 0.74 to 0.97 GB | 2.2 GB | 11.2 s |
| Upstream | 454 MB | | 4.4 s |

The live heap of the port is now near the resident memory of upstream. The
rest of the gap is the headroom of the garbage collector of Go, which lets
the heap grow to about twice the live data. A program that calls the
generator can set `GOGC` or `GOMEMLIMIT`. The library does not set them.
