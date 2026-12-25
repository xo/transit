; The injections of the small Just grammar. xo wrote this file (D145).
;
; The body of a recipe goes to the grammar shell with no line prefix and no
; interpolation, because they are nodes of the body. The first line of a
; script names its language.

((recipe_body
  !shebang) @injection.content
  (#set! injection.language "shell"))

((recipe_body
  shebang: (shebang) @_shebang) @injection.content
  (#match? @_shebang "[/ ](ba|da|k|z)?sh( |$)")
  (#set! injection.language "shell"))

((recipe_body
  shebang: (shebang) @_shebang) @injection.content
  (#match? @_shebang "python|uv run")
  (#set! injection.language "pythonlite"))

((recipe_body
  shebang: (shebang) @_shebang) @injection.content
  (#match? @_shebang "[/ ](node|bun|deno)")
  (#set! injection.language "javascriptlite"))

((recipe_body
  shebang: (shebang) @_shebang) @injection.content
  (#match? @_shebang "[/ ]ruby")
  (#set! injection.language "rubylite"))

((recipe_body
  shebang: (shebang) @_shebang) @injection.content
  (#match? @_shebang "[/ ]perl")
  (#set! injection.language "perl"))

((recipe_body
  shebang: (shebang) @_shebang) @injection.content
  (#match? @_shebang "[/ !](pwsh|powershell)")
  (#set! injection.language "powershell"))

((recipe_body
  shebang: (shebang) @_shebang) @injection.content
  (#match? @_shebang "[/ ]nu( |$)")
  (#set! injection.language "nushell"))

((recipe_body
  shebang: (shebang) @_shebang) @injection.content
  (#match? @_shebang "[/ ]fish( |$)")
  (#set! injection.language "fish"))

; A command between back quotes.
((command) @injection.content
  (#set! injection.language "shell"))
