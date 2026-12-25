; The highlights of the PlantUML grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt.
;
; A line is a list of items, so the patterns find the parts of a diagram
; from the order of the items. A node keyword holds an anonymous node with
; the name of the keyword, so a pattern such as (keyword "class") finds one
; keyword. When two patterns capture one node, the last one counts, so a
; pattern for a place comes after the pattern for the node.

[
  (comment)
  (block_comment)
] @comment

(identifier) @variable

(keyword) @keyword

[
  (directive)
  (preprocessor)
] @keyword.directive

(path) @string.special.path

[
  (text)
  (content)
  (message)
  (label)
  (component)
  (activity)
  (usecase_actor)
  (string)
] @string

(divider) @markup.heading

(swimlane) @label

(bullet) @punctuation.special

[
  (stereotype)
  (member_modifier)
] @attribute

(style_tag) @tag

(link) @string.special.url

(color) @constant

(start_end) @constant.builtin

[
  (number)
  (date)
] @number

[
  (arrow)
  (operator)
] @operator

(variable) @variable.special

(builtin) @function.builtin

(call
  name: [
    (identifier)
    (variable)
  ] @function)

[
  "::"
  ":"
  ","
  ";"
] @punctuation.delimiter

[
  "{"
  "}"
  "("
  ")"
] @punctuation.bracket

; The name of a type.
(line
  (keyword
    [
      "class"
      "interface"
      "enum"
      "annotation"
      "entity"
      "struct"
      "exception"
      "protocol"
      "metaclass"
      "object"
      "map"
      "extends"
      "implements"
    ])
  .
  (identifier) @type)

; The name of a package.
(line
  (keyword
    [
      "package"
      "namespace"
    ])
  .
  (identifier) @module)

; The name of a parameter of skinparam.
(line
  (keyword
    [
      "skinparam"
      "sprite"
    ])
  .
  (identifier) @property)

; The title of a diagram.
(line
  (keyword
    [
      "title"
      "caption"
      "mainframe"
    ])
  .
  (text) @markup.heading)

; A member whose name is a keyword, as in file : File.
(line
  .
  (keyword) @variable
  .
  (message))

; The keyword of a note with its text on the same line, as in note left : A.
(line
  .
  (keyword
    [
      "note"
      "hnote"
      "rnote"
      "ref"
      "backward"
    ]) @keyword
  .
  (message))
