# D145. A small grammar for each language of a Markdown code block

Status: Decided, amended by D157.

xo will write small grammars for the code blocks of Markdown, as "Write
small grammars for the code blocks of Markdown" in `docs/BACKLOG.md` says.
Eleven languages of tiers 1 and 2 already have a fixture grammar, such as
Shell, Python and JavaScript. The tests of phase 3 compare those fixtures
with the C runtime, so they must stay. Question 113 asked where the small
grammars go.

The maintainer decided on 2026-11-30:

1. xo writes a small grammar for each language of the list, also for a
   language that has a fixture grammar.
2. A small grammar for a language that has a fixture goes in a module with
   another name, next to the module of the fixture. For example, the small
   grammar for Shell goes in `grammars/shell`, next to `grammars/bash`.
3. The fixture grammars stay as they are, for the tests of phase 3.
4. A small grammar for a language with no grammar in transit goes in
   `grammars/<name>/`, as each grammar does now.
