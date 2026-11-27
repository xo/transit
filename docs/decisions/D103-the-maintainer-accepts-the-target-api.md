# D103. The maintainer accepts the target API

Status: Decided, amended by D119.

The maintainer accepted `docs/API.md` on 2026-10-01, after the maintainer
tried the example of rline in `example/transit` of rline. The example
highlights the text as the user types, and it completes at the cursor from the
parse states of the grammar, with the API of the document. This ends phase 1
(D54).

The acceptance holds for the document as it is in the commit that records
this decision, with the module `styles` and the choices of its section. A
change to the API after it is a decision first.

The maintainer holds the first module tag until the usql grammar is finished
(D43). Phase 4 ends with that tag.
