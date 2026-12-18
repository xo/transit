; The injections of the small JavaScript grammar. xo wrote this file (D145).
; The text of a template string after a tag, as in html`<p>${x}</p>`, is
; given to the grammar that the tag names. The substitutions are not part of
; the text.

((identifier) @_tag
  .
  (template_string
    (string_fragment) @injection.content)
  (#eq? @_tag "html")
  (#set! injection.language "html")
  (#set! injection.combined))

((identifier) @_tag
  .
  (template_string
    (string_fragment) @injection.content)
  (#eq? @_tag "css")
  (#set! injection.language "css")
  (#set! injection.combined))

((identifier) @_tag
  .
  (template_string
    (string_fragment) @injection.content)
  (#eq? @_tag "sql")
  (#set! injection.language "sql")
  (#set! injection.combined))

((identifier) @_tag
  .
  (template_string
    (string_fragment) @injection.content)
  (#any-of? @_tag "graphql" "gql")
  (#set! injection.language "graphql")
  (#set! injection.combined))
