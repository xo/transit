; The injections of the small Pug grammar. xo wrote this file (D145).
;
; A line of HTML and the lines like it go to the grammar htmllite as one
; document.

((html) @injection.content
  (#set! injection.language "htmllite")
  (#set! injection.combined))

; The code, the expressions and the values of the attributes are JavaScript.
; The brackets in them are children of the node, so the injection includes
; the children.
((javascript) @injection.content
  (#set! injection.language "javascriptlite")
  (#set! injection.include-children))

; The text of script. and of style.
((element
  (tag_name) @_tag
  (block_text) @injection.content)
  (#eq? @_tag "script")
  (#set! injection.language "javascriptlite"))

((element
  (tag_name) @_tag
  (block_text) @injection.content)
  (#eq? @_tag "style")
  (#set! injection.language "css"))

; The text of a filter goes to the grammar of the language that the name of
; the filter names.
((filter
  (filter_name) @_name
  (block_text) @injection.content)
  (#any-of? @_name "babel" "javascript" "uglify-js")
  (#set! injection.language "javascriptlite"))

((filter
  (filter_name) @_name
  (block_text) @injection.content)
  (#any-of? @_name "typescript")
  (#set! injection.language "typescriptlite"))

((filter
  (filter_name) @_name
  (block_text) @injection.content)
  (#any-of? @_name "coffee-script" "coffeescript" "coffee")
  (#set! injection.language "coffeescript"))

((filter
  (filter_name) @_name
  (block_text) @injection.content)
  (#any-of? @_name "css" "clean-css" "cssmin")
  (#set! injection.language "css"))

((filter
  (filter_name) @_name
  (block_text) @injection.content)
  (#any-of? @_name "scss")
  (#set! injection.language "scss"))

((filter
  (filter_name) @_name
  (block_text) @injection.content)
  (#any-of? @_name "sass")
  (#set! injection.language "sass"))

((filter
  (filter_name) @_name
  (block_text) @injection.content)
  (#any-of? @_name "less")
  (#set! injection.language "less"))

((filter
  (filter_name) @_name
  (block_text) @injection.content)
  (#any-of? @_name "markdown-it" "markdown" "marked")
  (#set! injection.language "markdown"))
