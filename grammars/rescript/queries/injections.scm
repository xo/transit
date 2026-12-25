; The injections of the small ReScript grammar. xo wrote this file (D145).
;
; The text of the extension points %raw and %ffi is JavaScript, and it goes
; to the grammar javascriptlite. The text of a regular expression in %re is
; not given to a grammar.

((extension) @_name
  .
  (list
    (element
      [
        (string
          (string_fragment) @injection.content)
        (template_string
          (string_fragment) @injection.content)
      ]))
  (#any-of? @_name "%raw" "%%raw" "%ffi")
  (#set! injection.language "javascriptlite")
  (#set! injection.combined))

; The text of %graphql is a query of GraphQL.
((extension) @_name
  .
  (list
    (element
      (template_string
        (string_fragment) @injection.content)))
  (#any-of? @_name "%graphql" "%%graphql")
  (#set! injection.language "graphqllite")
  (#set! injection.combined))
