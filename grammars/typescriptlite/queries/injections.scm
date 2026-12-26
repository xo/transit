; The injections of the small TypeScript grammar. xo wrote this file (D145).
; The text of a template string after a tag, as in html`<p>${x}</p>`, is
; given to the grammar that the tag names. The substitutions are not part of
; the text.
;
; The tag is an identifier, and the node after it is a template string, but a
; pattern that names them takes 60 ms to compile. A pattern here does not start
; with _, because transit switches off a pattern with injection.combined, and
; the query engine of upstream then reads outside its table of patterns. transit
; does not have that fault (D174).

([
  (program
    (_) @_tag
    .
    (_
      (string_fragment) @injection.content))
  (element
    (_) @_tag
    .
    (_
      (string_fragment) @injection.content))
]
  (#eq? @_tag "html")
  (#set! injection.language "html")
  (#set! injection.combined))

([
  (program
    (_) @_tag
    .
    (_
      (string_fragment) @injection.content))
  (element
    (_) @_tag
    .
    (_
      (string_fragment) @injection.content))
]
  (#eq? @_tag "css")
  (#set! injection.language "css")
  (#set! injection.combined))

([
  (program
    (_) @_tag
    .
    (_
      (string_fragment) @injection.content))
  (element
    (_) @_tag
    .
    (_
      (string_fragment) @injection.content))
]
  (#eq? @_tag "sql")
  (#set! injection.language "sql")
  (#set! injection.combined))

([
  (program
    (_) @_tag
    .
    (_
      (string_fragment) @injection.content))
  (element
    (_) @_tag
    .
    (_
      (string_fragment) @injection.content))
]
  (#any-of? @_tag "graphql" "gql")
  (#set! injection.language "graphql")
  (#set! injection.combined))
