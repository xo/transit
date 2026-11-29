# D148. A double colon in an argument of a meta command

Status: Decided.

psql reads the arguments of a backslash command with `psqlscanslash.l`.
That lexer has no rule for a cast. So in `x::foo`, it reads the first colon
as text and `:foo` as a variable, and with `\set foo bar`, `\echo x::foo`
prints `x:bar`. The usql grammar read `::` as a cast in every context, so
usql printed `x::foo`. The usql peer found this on 2026-11-30.

The maintainer decided on 2026-11-30:

1. In an argument of a meta command, the usql grammar reads `::name` as the
   character `:` and then the variable `:name`, as psql does.
2. In a statement, `::` is still a cast.
3. In a list of options of a meta command, such as `\chart bar (title=a::t)`,
   `::` is still text. The value of an option is one word, one string or one
   variable, so a word and then a variable is a parse error there. psql has
   no list of options, because usql adds it.

v0.7.11 holds the change.
