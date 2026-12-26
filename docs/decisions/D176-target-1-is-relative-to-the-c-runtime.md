# D176. Target 1 is relative to the C runtime

Status: Decided, amends D37.

Target 1 of D37 said that a parse after one key and the highlight query take
less than 2 ms on a statement of 10 KB. The measurements of D73 come from an
AMD Ryzen 9 9950X. There, a first parse in C takes 0.82 ms for json and 1.08 ms
for postgres. On a virtual machine with an Intel Xeon Gold 6248, a first parse
in C takes 2.4 to 4.0 ms. So `TestSpeedTargets` failed there for each grammar,
although the Go runtime was not slower in relation to C.

These are the times on the virtual machine on 2026-12-26. Each is
the best of three runs, with other programs running:

| Grammar | First parse, C | Key and highlight query, Go | Ratio |
| --- | --- | --- | --- |
| json | 2.52 ms | 2.74 ms | 1.09 |
| c | 3.36 ms | 2.69 ms | 0.80 |
| javascript | 3.46 ms | 4.48 ms | 1.29 |
| python | 4.03 ms | 4.61 ms | 1.14 |
| rust | 3.27 ms | 3.01 ms | 0.92 |
| postgres | 2.36 ms | 3.01 ms | 1.28 |

The maintainer decided on 2026-12-26 that target 1 is: a parse after one key
and the highlight query of the grammar take less than twice the time of a first
parse of the C runtime, for the same text on the same computer. For json and
postgres on the computer of D73, that is 1.6 ms and 2.2 ms, which is near the
2 ms of D37. Targets 2 and 3 do not change.
