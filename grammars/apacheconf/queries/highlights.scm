; The highlights of the small Apache httpd grammar. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt. When two
; patterns capture one node, the last one counts, so a pattern for a place
; comes after the pattern for the node. The names of the directives have no
; case, so a pattern for a name matches each case.

(comment) @comment

(directive_name) @keyword

((directive_name) @keyword.import
  (#match? @keyword.import "^(?i)(include|includeoptional|loadmodule|loadfile)$"))

(section_name) @tag

(string) @string

(escape_sequence) @string.escape

(regex) @string.regexp

(variable) @variable

(number) @number

(operator) @operator

((text) @boolean
  (#match? @boolean "^(?i)(on|off)$"))

((text) @constant.builtin
  (#match? @constant.builtin "^(?i)(all|none|granted|denied)$"))

; An option with a sign, as in Options -Indexes +FollowSymLinks.
((text) @constant
  (#match? @constant "^[+-][A-Za-z]+$"))

; The name of a module, as in LoadModule ssl_module a.so or in
; <IfModule !mod_ssl.c>.
(directive
  (directive_name) @keyword.import
  .
  (text) @module
  (#match? @keyword.import "^(?i)loadmodule$"))

(section_start
  (section_name) @tag
  .
  (text) @module
  (#match? @tag "^(?i)ifmodule$"))

; The flags of a rule, as in [L,R=301].
(flag) @attribute

"," @punctuation.delimiter

[
  "<"
  "</"
  ">"
  "["
  "]"
] @punctuation.bracket
