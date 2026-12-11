; The highlights of the Cypher grammar. xo wrote this file (D155). It uses
; only the capture names of styles/captures.txt.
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

(keyword) @keyword

(keyword
  [
    "ALTER"
    "CALL"
    "CREATE"
    "DELETE"
    "DENY"
    "DETACH"
    "DROP"
    "FILTER"
    "FINISH"
    "FOREACH"
    "GRANT"
    "INSERT"
    "LET"
    "LOAD"
    "MATCH"
    "MERGE"
    "OPTIONAL"
    "REMOVE"
    "RETURN"
    "REVOKE"
    "SET"
    "SHOW"
    "START"
    "TERMINATE"
    "UNION"
    "UNWIND"
    "USE"
    "WITH"
    "YIELD"
  ]) @keyword.statement

(keyword
  [
    "AND"
    "CONTAINS"
    "ENDS"
    "IN"
    "IS"
    "NOT"
    "OR"
    "STARTS"
    "XOR"
  ]) @keyword.operator

(keyword
  [
    "CASE"
    "ELSE"
    "END"
    "THEN"
    "WHEN"
  ]) @keyword.conditional

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#match? @function.builtin "^(?i)(abs|acos|asin|atan|atan2|avg|ceil|char_length|character_length|coalesce|collect|cos|cot|count|date|datetime|degrees|distance|duration|e|elementid|endnode|exists|exp|floor|haversin|head|id|isempty|keys|labels|last|left|length|localdatetime|localtime|log|log10|ltrim|max|min|nodes|normalize|nullif|percentilecont|percentiledisc|pi|point|properties|radians|rand|range|reduce|relationships|replace|reverse|right|round|rtrim|sign|sin|size|split|sqrt|startnode|stdev|stdevp|substring|sum|tail|tan|time|timestamp|toboolean|tofloat|tointeger|tolower|tostring|toupper|trim|type|valuetype)$"))

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.call))

; A label or the type of a relationship, as in (n:Person) and [:KNOWS],
; and a label after another label, as in (n:A|B).
(label) @type

(list
  (element
    (label)
    .
    (operator)
    .
    (identifier) @type))

(array
  (element
    (label)
    .
    (operator)
    .
    (identifier) @type))

; The key of a map, as in {name: 'x'}, and its value.
(object
  (element
    .
    (identifier) @property
    .
    ":"
    .
    (identifier)? @variable))

; The name of a procedure after CALL, as in CALL db.labels().
((keyword
  "CALL")
  .
  (identifier) @module
  .
  (member))

; The alias after AS.
((keyword
  "AS")
  .
  (identifier) @variable)
