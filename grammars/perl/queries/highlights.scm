; The highlights of the small Perl grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as (keyword "sub")
; finds one keyword. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

(pod) @comment.documentation

(data_section) @comment

[
  (string)
  (quote)
  (heredoc_start)
  (heredoc_body)
  (heredoc_end)
] @string

(command) @string.special

(escape_sequence) @string.escape

[
  (regex)
  (match)
  (substitution)
] @string.regex

[
  (number)
  (version)
] @number

(operator) @operator

"->" @operator

[
  ","
  ";"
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

(deref
  [
    "${"
    "@{"
    "%{"
    "$#{"
    "&{"
    "*{"
  ] @punctuation.special)

(variable) @variable

(interpolation) @variable

; The special variables of Perl, as in $_, @ARGV, %ENV or $!.
((variable) @variable.builtin
  (#match? @variable.builtin
    "^([$@%]_|[$@%](ARGV|ENV|INC|STDIN|STDOUT|STDERR|ARGVOUT)|\\$[0-9]+|\\$[^A-Za-z0-9_{#$:]|\\$\\$|\\$\\^.|\\$\\{\\^.*|@[+-]|%[+-]|\\$(a|b|0))$"))

(readline) @variable.builtin

(identifier) @variable

((identifier) @constant.builtin
  (#any-of? @constant.builtin "STDIN" "STDOUT" "STDERR" "ARGV" "DATA"))

; The functions of Perl, as in print, push or join.
((identifier) @function.builtin
  (#any-of? @function.builtin
    "abs" "bless" "binmode" "chdir" "chmod" "chomp" "chop" "chr" "close"
    "closedir" "croak" "confess" "defined" "delete" "die" "each" "eof" "eval"
    "exec" "exists" "exit" "glob" "grep" "hex" "index" "int" "join" "keys"
    "kill" "lc" "lcfirst" "length" "local" "localtime" "map" "mkdir" "oct"
    "open" "opendir" "ord" "pack" "pop" "pos" "print" "printf" "push" "rand"
    "readdir" "readline" "ref" "rename" "reverse" "rindex" "rmdir" "say"
    "scalar" "seek" "shift" "sleep" "sort" "splice" "split" "sprintf" "sqrt"
    "srand" "stat" "substr" "system" "tell" "time" "uc" "ucfirst" "undef"
    "unlink" "unpack" "unshift" "utime" "values" "wait" "waitpid" "wantarray"
    "warn" "write"))

; A name with :: or in the style of a class before ->, as in Foo::Bar->new.
((identifier) @type
  (#match? @type "::"))

(keyword) @keyword

(keyword
  "sub") @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "else"
    "elsif"
    "if"
    "unless"
  ]) @keyword.conditional

(keyword
  [
    "do"
    "for"
    "foreach"
    "last"
    "next"
    "redo"
    "until"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "no"
    "package"
    "require"
    "use"
  ]) @keyword.import

(keyword
  [
    "and"
    "cmp"
    "eq"
    "ge"
    "gt"
    "le"
    "lt"
    "ne"
    "not"
    "or"
    "x"
    "xor"
  ]) @keyword.operator

(keyword
  [
    "local"
    "my"
    "our"
    "state"
  ]) @keyword.storage

(keyword
  [
    "__FILE__"
    "__LINE__"
    "__PACKAGE__"
    "__SUB__"
  ]) @constant.builtin

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "bless" "chomp" "close" "defined" "delete" "die" "each" "eval" "exists"
    "grep" "join" "keys" "length" "map" "open" "print" "printf" "push" "ref"
    "say" "scalar" "shift" "sort" "splice" "split" "sprintf" "substr"
    "unshift" "values" "warn"))

(method
  (identifier) @function.method.call)

(method
  (call
    name: (identifier) @function.method.call))

; The name of a sub, as in sub greet { or sub greet($x) {.
((keyword
  "sub")
  .
  [
    (identifier) @function
    (call
      name: (identifier) @function)
  ])

; The name of a module, as in use strict, use Foo::Bar or package Foo.
((keyword
  [
    "no"
    "package"
    "require"
    "use"
  ])
  .
  (identifier) @module)

; A name before =>, as in (name => 1), is a key.
(_
  (_
    .
    [
      (identifier)
      (keyword)
    ] @string.special.key
    .
    (operator) @operator
    (#eq? @operator "=>")))

(ERROR
  (_
    .
    [
      (identifier)
      (keyword)
    ] @string.special.key
    .
    (operator) @operator
    (#eq? @operator "=>")))

; A name alone in a subscript, as in $h{key}, is a key.
(subscript
  "{"
  (element
    .
    [
      (identifier)
      (keyword)
    ] @string.special.key .))
