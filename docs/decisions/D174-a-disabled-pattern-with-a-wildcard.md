# D174. A disabled pattern that starts with a wildcard

Status: Decided.

`ts_query_disable_pattern` of upstream removes a pattern from the pattern map
of a query. The entries of the patterns that start with `_` come first in the
map, and `wildcard_root_pattern_count` counts them. The function does not lower
that count. After it, C takes the pattern that follows for one that starts with
a wildcard, and it reads outside the map when the map is too short. The port
had the same fault. Go panicked with `index out of range`, or the query lost
matches.

The package `inject` disables patterns, so an injection query of a user with
`injection.combined` and a pattern that starts with `_` could stop a program.

The maintainer decided on 2026-12-26 that `disablePattern` lowers the count
when it removes a pattern that starts with a wildcard. This is a deliberate
difference from upstream. A query with no such pattern gives the same matches
as before. `TestQueryBindingDisableWildcard` disables each set of the patterns
of a query, and makes sure that the other patterns keep their matches.
