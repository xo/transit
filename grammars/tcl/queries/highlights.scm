; The highlights of the small grammar of Tcl. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a command as a list of words, so the patterns find a
; keyword from the name of the command. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(number) @number

(variable) @variable

((variable) @variable.builtin
  (#match? @variable.builtin "^\\$(::)?(argc|argv|argv0|env|errorCode|errorInfo|tcl_platform|auto_path)\\b"))

(expand) @operator

; An operator of an expression, such as == or &&, and an option, such as
; -nocase.
((word) @operator
  (#match? @operator "^([-+*/%<>!=&|^~?:]+|eq|ne|in|ni)$"))

((word) @variable.parameter
  (#match? @variable.parameter "^-[A-Za-z]"))

((word) @boolean
  (#any-of? @boolean "true" "false" "yes" "no" "on" "off"))

";" @punctuation.delimiter

[
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(index
  [
    "("
    ")"
  ] @punctuation.bracket)

; The name of a command, and the commands of Tcl.
(command
  name: (word) @function.call)

((command
  name: (word) @function.builtin)
  (#any-of? @function.builtin
    "after" "append" "array" "binary" "cd" "clock" "close" "concat" "dict"
    "encoding" "eof" "error" "eval" "exec" "exit" "expr" "fconfigure"
    "file" "flush" "format" "gets" "glob" "incr" "info" "interp" "join"
    "lappend" "lassign" "lindex" "linsert" "list" "llength" "lmap" "lrange"
    "lrepeat" "lreplace" "lreverse" "lsearch" "lset" "lsort" "open" "puts"
    "pwd" "read" "regexp" "regsub" "rename" "scan" "seek" "set" "socket"
    "source" "split" "string" "subst" "tell" "time" "trace" "unset"
    "update" "uplevel" "upvar" "vwait"))

((command
  name: (word) @keyword)
  (#any-of? @keyword "global" "variable" "namespace" "apply" "coroutine"
    "yield" "tailcall"))

((command
  name: (word) @keyword.import)
  (#eq? @keyword.import "package"))

((command
  name: (word) @keyword.conditional)
  (#any-of? @keyword.conditional "if" "switch"))

((command
  name: (word) @keyword.repeat)
  (#any-of? @keyword.repeat "for" "foreach" "while" "break" "continue"))

((command
  name: (word) @keyword.return)
  (#eq? @keyword.return "return"))

((command
  name: (word) @keyword.exception)
  (#any-of? @keyword.exception "catch" "try" "throw"))

; The words then, elseif and else of if, in any place of a command. A
; pattern that also captured the name if would match once for each word,
; and the highlighter keeps only the last match that captures the name.
((word) @keyword.conditional
  (#any-of? @keyword.conditional "then" "elseif" "else"))

; The name of a procedure and its parameters, as in proc greet {name}.
(keyword) @keyword.function

(command
  name: (keyword)
  .
  (word) @function)

(command
  name: (keyword)
  .
  (word)
  .
  (braced_word
    (command
      (word) @variable.parameter)))

; A parameter with a default value, as in {greeting "Hello"}.
(command
  name: (keyword)
  .
  (word)
  .
  (braced_word
    (command
      (braced_word
        (command
          name: (word) @variable.parameter)))))

; The name of a variable, as in set x 1.
((command
  name: (word) @function.builtin
  .
  (word) @variable)
  (#any-of? @function.builtin "set" "incr" "append" "lappend" "unset"
    "variable" "global" "upvar"))
