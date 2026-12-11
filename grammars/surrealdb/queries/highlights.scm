; The highlights of the SurrealQL grammar. xo wrote this file (D155). It
; uses only the capture names of styles/captures.txt.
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

(record_id) @constant

(parameter) @variable.parameter

[
  (operator)
  "<"
  ">"
] @operator

[
  ","
  ":"
  "::"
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

(keyword) @keyword

(keyword
  [
    "ALTER"
    "BEGIN"
    "BREAK"
    "CANCEL"
    "COMMIT"
    "CONTINUE"
    "CREATE"
    "DEFINE"
    "DELETE"
    "INFO"
    "INSERT"
    "KILL"
    "LET"
    "LIVE"
    "REBUILD"
    "RELATE"
    "REMOVE"
    "SELECT"
    "SHOW"
    "SLEEP"
    "UPDATE"
    "UPSERT"
    "USE"
  ]) @keyword.statement

(keyword
  [
    "ALLINSIDE"
    "AND"
    "ANYINSIDE"
    "CONTAINS"
    "CONTAINSALL"
    "CONTAINSANY"
    "CONTAINSNONE"
    "CONTAINSNOT"
    "IN"
    "INSIDE"
    "INTERSECTS"
    "IS"
    "MATCHES"
    "NONEINSIDE"
    "NOT"
    "NOTINSIDE"
    "OR"
    "OUTSIDE"
  ]) @keyword.operator

(keyword
  [
    "ELSE"
    "END"
    "IF"
    "THEN"
    "WHEN"
  ]) @keyword.conditional

(keyword
  [
    "RETURN"
    "THROW"
  ]) @keyword.return

(keyword
  "FOR") @keyword.repeat

(call
  name: (identifier) @function.call)

; The name of a module before ::, as in string::len(s) and fn::greet().
((identifier) @module
  .
  (path))

((path
  (identifier) @module)
  .
  (path))

(path
  (call
    name: (identifier) @function.call))

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.call))

; The type in a cast, as in <int> and <record<person>>.
(_
  "<"
  .
  (identifier) @type
  .
  [
    "<"
    ">"
  ])

; The key of an object, as in {name: 'x'}.
(object
  (element
    .
    (identifier) @property
    .
    ":"))

; The name of a table or of another object after the keyword that names
; it.
((keyword
  [
    "CREATE"
    "DELETE"
    "FROM"
    "INTO"
    "ON"
    "TABLE"
    "UPDATE"
    "UPSERT"
  ])
  .
  (identifier) @type)

; The name of a field after FIELD, and its type after TYPE.
((keyword
  "FIELD")
  .
  (identifier) @property)

((keyword
  "TYPE")
  .
  (identifier) @type)

; The alias after AS.
((keyword
  "AS")
  .
  (identifier) @variable)
