; The highlights of the small Apex grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword in lower case, so a pattern
; such as (keyword "class") finds one keyword in any case. A name matches
; in any case too, so a pattern that finds a name by its text starts its
; regular expression with (?i). When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

; A comment of ApexDoc, as in /** Returns the name. */.
((comment) @comment.documentation
  (#match? @comment.documentation "^/[*][*]"))

(string) @string

(escape_sequence) @string.escape

[
  (date)
  (number)
] @number

(boolean) @boolean

(null) @constant.builtin

(operator) @operator

[
  ","
  ";"
  ":"
  "."
  "?."
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(identifier) @variable

; By the conventions of Apex, a name that starts with a capital letter
; names a type, and a name in capitals names a constant.
((identifier) @type
  (#match? @type "^[A-Z]"))

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

((identifier) @type.builtin
  (#match? @type.builtin
    "^(?i)(blob|boolean|date|datetime|decimal|double|id|integer|list|long|map|object|set|sobject|string|time)$"))

(keyword) @keyword

(keyword
  "void") @type.builtin

(keyword
  [
    "super"
    "this"
  ]) @variable.builtin

(keyword
  "return") @keyword.return

(keyword
  [
    "else"
    "if"
    "switch"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "do"
    "for"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "catch"
    "finally"
    "throw"
    "try"
  ]) @keyword.exception

(keyword
  [
    "class"
    "enum"
    "extends"
    "implements"
    "interface"
    "trigger"
  ]) @keyword.type

(keyword
  [
    "abstract"
    "final"
    "global"
    "inherited"
    "override"
    "private"
    "protected"
    "public"
    "sharing"
    "static"
    "testmethod"
    "transient"
    "virtual"
    "webservice"
    "without"
  ]) @keyword.modifier

((keyword
  "with") @keyword.modifier
  .
  (keyword
    "sharing"))

(keyword
  [
    "instanceof"
    "new"
  ]) @keyword.operator

(annotation) @attribute

(call
  name: (identifier) @function.method.call)

(member
  (identifier) @property)

((member
  (identifier) @constant)
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

(member
  (call
    name: (identifier) @function.method.call))

; A type in a namespace or a class, as in new Map<Id, Shape.Point>.
((operator) @_op
  .
  (identifier)
  .
  (member
    (identifier) @type)
  (#eq? @_op "<"))

; The words of a query.
(query
  (keyword) @keyword)

(query
  (list
    (keyword) @keyword))

(query
  (keyword
    [
      "and"
      "excludes"
      "in"
      "includes"
      "like"
      "not"
      "or"
    ]) @keyword.operator)

(query
  (list
    (keyword
      [
        "and"
        "excludes"
        "in"
        "includes"
        "like"
        "not"
        "or"
      ]) @keyword.operator))

; The fields of a query.
(query
  (identifier) @property)

(query
  (list
    (identifier) @property))

; The object of a query, as in FROM Account.
((keyword
  [
    "from"
    "returning"
  ])
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

; The name of a method that a declaration makes, as in void run() or
; String name(). A call with a parameter, as in List<T> of(T a), is a
; declaration too.
((keyword
  "void")
  .
  (call
    name: (identifier) @function.method))

[
  (program
    (identifier)
    .
    (call
      name: (identifier) @function.method))
  (element
    (identifier)
    .
    (call
      name: (identifier) @function.method))
]

(call
  name: (identifier) @function.method
  (element
    .
    [
      (identifier)
      (array)
    ]
    .
    (identifier)
    .))

; The parameters of a method, as in (Integer count, String name). Two names
; in a row in a part of a call are a type and a parameter.
(call
  (element
    .
    (identifier)
    .
    (identifier) @variable.parameter))

; The name of a type that a declaration makes, as in class Shape.
((keyword
  [
    "class"
    "enum"
    "interface"
  ])
  .
  (identifier) @type)

; The type after new, as in new Account(Name = 'x').
((keyword
  "new")
  .
  (call
    name: (identifier) @type))

; A trigger, as in trigger T on Account (before insert, after update).
((keyword
  "trigger")
  .
  (identifier) @type.definition
  .
  (keyword
    "on")
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

(element
  .
  (identifier) @keyword.modifier
  .
  (keyword
    [
      "delete"
      "insert"
      "undelete"
      "update"
    ])
  .
  (#match? @keyword.modifier "^(?i)(before|after)$"))

; The class Trigger, as in Trigger.new.
((keyword
  "trigger") @type
  .
  (member))

; The accessors of a property, as in { get; private set; }.
((identifier) @keyword.function
  .
  [
    ";"
    (block)
  ]
  (#match? @keyword.function "^(?i)(get|set)$"))

; The name of a field in a constructor, as in Account(Name = 'x'), or in an
; annotation, as in @AuraEnabled(cacheable=true).
(call
  (element
    .
    (identifier) @variable.parameter
    .
    (operator) @_op
    (#eq? @_op "=")))

((annotation)
  .
  (list
    (element
      (identifier) @variable.parameter
      .
      (operator) @_op
      (#eq? @_op "="))))
