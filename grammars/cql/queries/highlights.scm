; The highlights of the CQL grammar. xo wrote this file (D155). It uses only
; the capture names of styles/captures.txt.
;
; A statement of the grammar is a list of items, so the patterns find the
; parts of a statement from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword in upper case, so a pattern
; such as (keyword "AS") finds one keyword. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(string) @string

(number) @number

(boolean) @boolean

(null) @constant.builtin

(parameter) @variable.parameter

(operator) @operator

[
  ","
  ":"
  "."
  ";"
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

; The types of CQL are identifiers.
((identifier) @type.builtin
  (#match? @type.builtin "^(?i)(ascii|bigint|blob|boolean|counter|date|decimal|double|duration|float|frozen|inet|int|list|map|smallint|text|time|timestamp|timeuuid|tinyint|tuple|uuid|varchar|varint|vector)$"))

(keyword) @keyword

(keyword
  [
    "ALTER"
    "APPLY"
    "BATCH"
    "BEGIN"
    "CREATE"
    "DELETE"
    "DESCRIBE"
    "DROP"
    "GRANT"
    "INSERT"
    "REVOKE"
    "SELECT"
    "TRUNCATE"
    "UPDATE"
    "USE"
  ]) @keyword.statement

(keyword
  [
    "AND"
    "CONTAINS"
    "IN"
    "IS"
    "LIKE"
    "NOT"
    "OR"
  ]) @keyword.operator

; LIST, as in LIST ROLES, is also the name of a type, so it is an
; identifier.
(statement
  .
  (identifier) @keyword.statement
  (#match? @keyword.statement "^(?i)list$"))

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#match? @function.builtin "^(?i)(avg|cast|count|currentdate|currenttime|currenttimestamp|currenttimeuuid|dateof|fromjson|max|maxtimeuuid|min|mintimeuuid|now|sum|todate|tojson|totimestamp|token|tounixtimestamp|ttl|unixtimestampof|uuid|writetime)$"))

(member
  (identifier) @variable.member)

; A type that is not a type of CQL, such as a type that CREATE TYPE makes,
; is a type in the places below.

; The name of a column comes first in an element of a group, as in (id int)
; and (a, b), and a type can come after it.
(list
  (element
    .
    (identifier) @variable.member
    (#not-match? @variable.member "^(?i)(ascii|bigint|blob|boolean|counter|date|decimal|double|duration|float|frozen|inet|int|list|map|smallint|text|time|timestamp|timeuuid|tinyint|tuple|uuid|varchar|varint|vector)$")))

(element
  .
  (identifier)
  .
  (identifier) @type
  (#not-match? @type "^(?i)(ascii|bigint|blob|boolean|counter|date|decimal|double|duration|float|frozen|inet|int|list|map|smallint|text|time|timestamp|timeuuid|tinyint|tuple|uuid|varchar|varint|vector)$"))

; The type of CAST(x AS int).
(call
  (element
    (keyword
      "AS")
    .
    (identifier) @type
    (#not-match? @type "^(?i)(ascii|bigint|blob|boolean|counter|date|decimal|double|duration|float|frozen|inet|int|list|map|smallint|text|time|timestamp|timeuuid|tinyint|tuple|uuid|varchar|varint|vector)$")))

; The key of a map, as in {a: 1}.
(object
  (element
    .
    (identifier) @property
    .
    ":"))

; The name of a table, a type or another object after the keyword that
; names it, with its keyspace before a dot.
((keyword
  [
    "COLUMNFAMILY"
    "EXISTS"
    "FROM"
    "INDEX"
    "INTO"
    "TABLE"
    "TRIGGER"
    "TYPE"
    "UPDATE"
    "VIEW"
  ])
  .
  (identifier) @type)

((keyword
  [
    "COLUMNFAMILY"
    "EXISTS"
    "FROM"
    "INDEX"
    "INTO"
    "TABLE"
    "TRIGGER"
    "TYPE"
    "UPDATE"
    "VIEW"
  ])
  .
  (identifier) @module
  .
  (member
    (identifier) @type))

((keyword
  [
    "KEYSPACE"
    "USE"
  ])
  .
  (identifier) @module)

; The name of a function after the keyword that names it, as in CREATE
; FUNCTION f.
((keyword
  [
    "AGGREGATE"
    "FUNCTION"
  ])
  .
  [
    (identifier) @function
    (call
      name: (identifier) @function)
  ])

((keyword
  [
    "AGGREGATE"
    "FUNCTION"
  ])
  .
  (identifier) @module
  .
  (member
    [
      (identifier) @function
      (call
        name: (identifier) @function)
    ]))

; The alias after AS in a selection.
(statement
  (keyword
    "AS")
  .
  (identifier) @variable)
