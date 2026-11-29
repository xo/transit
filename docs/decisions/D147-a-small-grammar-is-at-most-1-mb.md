# D147. The parser of a small grammar is at most 1 MB

Status: Decided.

The maintainer asked for small grammars for the code blocks of Markdown that
use little memory (D145). Today the `parser.go` of a fixture grammar runs
from 23 KB for JSON to 11 MB for C++. Question 115 asked for a size limit.

The maintainer decided on 2026-11-30:

1. The `parser.go` of a small grammar is at most 1 MB.
2. A test of the repository makes sure that each small grammar stays under
   the limit.
3. If a language needs more, its grammar leaves out forms until it fits.
   `docs/BACKLOG.md` lists the forms that each small grammar leaves out.
4. The limit does not apply to the fixture grammars or to the SQL grammars.
