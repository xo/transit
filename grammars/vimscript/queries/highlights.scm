; The highlights of the small grammar of Vim script. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt.
;
; The grammar reads a command as its name and a list of items, so the
; patterns find a keyword from the name of the command. Vim takes an
; abbreviation of a name, such as fu for function, so a pattern matches
; each abbreviation. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

[
  (string)
  (literal_string)
] @string

(number) @number

(key) @constant.builtin

(operator) @operator

[
  ","
  ":"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

"|" @punctuation.delimiter

(range) @number

(identifier) @variable

(scoped_identifier) @variable

((scoped_identifier) @variable.builtin
  (#match? @variable.builtin "^v:"))

((scoped_identifier) @variable.parameter
  (#match? @variable.parameter "^a:"))

[
  (option)
  (register)
  (environment_variable)
] @variable.builtin

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

; The name of a command. A command of the user starts with a capital.
(command_name) @keyword

((command_name) @function.call
  (#match? @function.call "^[A-Z]"))

((command_name) @keyword.function
  (#match? @keyword.function "^(endf|endfu|endfun|endfunc|endfunct|endfuncti|endfunctio|endfunction|enddef)$"))

((command_name) @keyword.conditional
  (#match? @keyword.conditional "^(if|elsei|elseif|el|els|else|en|end|endi|endif)$"))

((command_name) @keyword.repeat
  (#match? @keyword.repeat "^(for|endfo|endfor|wh|whi|whil|while|endw|endwh|endwhi|endwhil|endwhile|brea|break|con|cont|conti|contin|continu|continue)$"))

((command_name) @keyword.return
  (#match? @keyword.return "^(retu|retur|return|fini|finis|finish)$"))

((command_name) @keyword.exception
  (#match? @keyword.exception "^(try|cat|catc|catch|fina|final|finall|finally|endt|endtr|endtry|th|thr|thro|throw)$"))

((command_name) @keyword.storage
  (#match? @keyword.storage "^(let|cons|const|unl|unle|unlet|var)$"))

((command_name) @keyword.import
  (#match? @keyword.import "^(so|sou|sour|sourc|source|ru|run|runt|runti|runtim|runtime|packadd)!?$"))

; The functions of Vim start with a small letter. A function of the user
; starts with a capital, has a scope, as in s:Func, or names its script, as
; in foo#bar.
(call
  name: (_) @function.call)

((call
  name: (identifier) @function.builtin)
  (#match? @function.builtin "^[a-z][a-z0-9_]*$"))

; The name of a function and its parameters, as in function! s:Greet(name).
(keyword) @keyword.function

((keyword)
  .
  (call
    name: (_) @function))

((keyword)
  .
  (call
    name: (_)
    (identifier) @variable.parameter))

; The word in after for, as in for x in list.
((command
  name: (command_name) @keyword.repeat
  (identifier) @keyword)
  (#eq? @keyword.repeat "for")
  (#eq? @keyword "in"))
