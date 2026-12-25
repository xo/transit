; The injections of the small Haml grammar. xo wrote this file (D145).
;
; A line of HTML and the lines like it go to the grammar htmllite as one
; document.

((html) @injection.content
  (#set! injection.language "htmllite")
  (#set! injection.combined))

; The code and the values of the attributes are Ruby. The brackets in them
; are children of the node, so the injection includes the children.
((ruby) @injection.content
  (#set! injection.language "rubylite")
  (#set! injection.include-children))

; The text of a filter goes to the grammar of the language that the name of
; the filter names.
((filter
  (filter_name) @_name
  (filter_text) @injection.content)
  (#any-of? @_name "javascript")
  (#set! injection.language "javascriptlite"))

((filter
  (filter_name) @_name
  (filter_text) @injection.content)
  (#any-of? @_name "typescript")
  (#set! injection.language "typescriptlite"))

((filter
  (filter_name) @_name
  (filter_text) @injection.content)
  (#any-of? @_name "coffee" "coffeescript")
  (#set! injection.language "coffeescript"))

((filter
  (filter_name) @_name
  (filter_text) @injection.content)
  (#any-of? @_name "css")
  (#set! injection.language "css"))

((filter
  (filter_name) @_name
  (filter_text) @injection.content)
  (#any-of? @_name "scss")
  (#set! injection.language "scss"))

((filter
  (filter_name) @_name
  (filter_text) @injection.content)
  (#any-of? @_name "sass")
  (#set! injection.language "sass"))

((filter
  (filter_name) @_name
  (filter_text) @injection.content)
  (#any-of? @_name "less")
  (#set! injection.language "less"))

((filter
  (filter_name) @_name
  (filter_text) @injection.content)
  (#any-of? @_name "markdown")
  (#set! injection.language "markdown"))

((filter
  (filter_name) @_name
  (filter_text) @injection.content)
  (#any-of? @_name "ruby")
  (#set! injection.language "rubylite"))
