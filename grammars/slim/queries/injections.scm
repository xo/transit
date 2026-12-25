; The injections of the small Slim grammar. xo wrote this file (D145).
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

; The text of an engine goes to the grammar of the language that the name of
; the engine names.
((engine
  (engine_name) @_name
  (engine_text) @injection.content)
  (#any-of? @_name "javascript:")
  (#set! injection.language "javascriptlite"))

((engine
  (engine_name) @_name
  (engine_text) @injection.content)
  (#any-of? @_name "typescript:")
  (#set! injection.language "typescriptlite"))

((engine
  (engine_name) @_name
  (engine_text) @injection.content)
  (#any-of? @_name "coffee:")
  (#set! injection.language "coffeescript"))

((engine
  (engine_name) @_name
  (engine_text) @injection.content)
  (#any-of? @_name "css:")
  (#set! injection.language "css"))

((engine
  (engine_name) @_name
  (engine_text) @injection.content)
  (#any-of? @_name "scss:")
  (#set! injection.language "scss"))

((engine
  (engine_name) @_name
  (engine_text) @injection.content)
  (#any-of? @_name "sass:")
  (#set! injection.language "sass"))

((engine
  (engine_name) @_name
  (engine_text) @injection.content)
  (#any-of? @_name "less:")
  (#set! injection.language "less"))

((engine
  (engine_name) @_name
  (engine_text) @injection.content)
  (#any-of? @_name "liquid:")
  (#set! injection.language "liquid"))

((engine
  (engine_name) @_name
  (engine_text) @injection.content)
  (#any-of? @_name "markdown:")
  (#set! injection.language "markdown"))

((engine
  (engine_name) @_name
  (engine_text) @injection.content)
  (#any-of? @_name "ruby:" "opal:")
  (#set! injection.language "rubylite"))
