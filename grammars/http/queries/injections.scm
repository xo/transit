; The injections of the HTTP grammar. xo wrote this file with the grammar
; (D145).
;
; The body of a message goes to the grammar of the media type that its
; header Content-Type names: JSON to jsonlite, XML to xml and HTML to
; htmllite. A header of another name does not match, because each pattern
; tests the name and the value of the same header. A reference to a
; variable, such as {{name}}, is a child of the body, so the injection
; leaves it out.

((message
  (header
    (header_name) @_name
    (header_value) @_value)
  (body) @injection.content)
  (#match? @_name "^[Cc][Oo][Nn][Tt][Ee][Nn][Tt]-[Tt][Yy][Pp][Ee]$")
  (#match? @_value "[/+][Jj][Ss][Oo][Nn]")
  (#set! injection.language "jsonlite"))

((message
  (header
    (header_name) @_name
    (header_value) @_value)
  (body) @injection.content)
  (#match? @_name "^[Cc][Oo][Nn][Tt][Ee][Nn][Tt]-[Tt][Yy][Pp][Ee]$")
  (#match? @_value "[/+][Xx][Mm][Ll]")
  (#not-match? @_value "/[Xx][Hh][Tt][Mm][Ll]")
  (#set! injection.language "xml"))

((message
  (header
    (header_name) @_name
    (header_value) @_value)
  (body) @injection.content)
  (#match? @_name "^[Cc][Oo][Nn][Tt][Ee][Nn][Tt]-[Tt][Yy][Pp][Ee]$")
  (#match? @_value "/[Xx]?[Hh][Tt][Mm][Ll]")
  (#set! injection.language "htmllite"))
