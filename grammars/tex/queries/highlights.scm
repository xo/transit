; The highlights of the TeX grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt. When two patterns capture
; one node, the last one counts, so a pattern for a place comes after the
; pattern for the node. A pattern for an argument captures the items in
; the group, so that the braces keep their color. A pattern that tests the name of a command captures
; the name as @function, so that the name keeps its color.

[
  (comment)
  (comment_environment)
] @comment

(command_name) @function

; A command of one character that is not a letter, such as \% or \\.
(command
  name: (command_name) @string.escape
  (#match? @string.escape "^\\\\[^a-zA-Z@]$"))

[
  (inline_math)
  (display_math)
] @string.special

(inline_math
  [
    "$"
    "\\("
    "\\)"
  ] @punctuation.special)

(display_math
  [
    "$$"
    "\\["
    "\\]"
  ] @punctuation.special)

(operator) @operator

[
  (inline_verbatim)
  (verbatim)
] @markup.raw

(special_character) @punctuation.special

(parameter) @variable.parameter

[
  "{"
  "}"
  "["
  "]"
  (bracket)
] @punctuation.bracket

; \begin and \end, and the name of the environment.
(begin
  command: _ @keyword)

(end
  command: _ @keyword)

(environment_name) @label

; The begin and the end of a verbatim environment.
[
  (verbatim_environment)
  (verbatim_star_environment)
  (fancy_verbatim_environment)
  (lstlisting_environment)
  (minted_environment)
] @keyword

; The title of a part of the document.
(command
  name: (command_name) @function
  (#match? @function "^\\\\(part|chapter|section|subsection|subsubsection|paragraph|subparagraph)\\*?$")
  (curly_group
    (_) @markup.heading))

(command
  name: (command_name) @function
  (#any-of? @function "\\emph" "\\textit" "\\textsl")
  (curly_group
    (_) @markup.italic))

(command
  name: (command_name) @function
  (#eq? @function "\\textbf")
  (curly_group
    (_) @markup.strong))

(command
  name: (command_name) @function
  (#eq? @function "\\underline")
  (curly_group
    (_) @markup.underline))

(command
  name: (command_name) @function
  (#any-of? @function "\\texttt" "\\path")
  (curly_group
    (_) @markup.raw))

; The first argument of \url and of \href.
(command
  name: (command_name) @function
  (#any-of? @function "\\url" "\\href")
  .
  (curly_group
    (_) @markup.link.url))

; A key of a label, of a reference or of a citation.
(command
  name: (command_name) @function
  (#match? @function "^\\\\(label|ref|eqref|pageref|autoref|cref|Cref|nameref|cite[a-z]*|nocite)$")
  (curly_group
    (_) @markup.link.label))

; A package, a class and a file.
(command
  name: (command_name) @function
  (#any-of? @function "\\usepackage" "\\RequirePackage" "\\documentclass")
  (curly_group
    (_) @module))

(command
  name: (command_name) @function
  (#any-of? @function "\\input" "\\include" "\\includegraphics" "\\bibliography" "\\addbibresource")
  (curly_group
    (_) @string.special.path))

; The name of a new command.
(command
  name: (command_name) @function
  (#match? @function "^\\\\(newcommand|renewcommand|providecommand|DeclareRobustCommand)\\*?$")
  .
  (curly_group
    (command
      name: (command_name) @function.macro)))
