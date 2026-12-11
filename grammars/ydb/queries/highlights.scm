; The highlights of the YQL grammar. xo wrote this file (D155). It uses only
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
  "<|"
  "|>"
] @punctuation.bracket

(identifier) @variable

; The types of YQL are identifiers.
((identifier) @type.builtin
  (#match? @type.builtin "^(?i)(bool|bytes|callable|date|date32|datetime|datetime64|decimal|dict|double|dynumber|emptydict|emptylist|enum|float|flow|int8|int16|int32|int64|interval|interval64|json|jsondocument|list|optional|resource|set|stream|string|struct|tagged|text|timestamp|timestamp64|tuple|tzdate|tzdatetime|tztimestamp|uint8|uint16|uint32|uint64|utf8|uuid|variant|void|yson)$"))

(keyword) @keyword

(keyword
  [
    "ALTER"
    "ANALYZE"
    "BACKUP"
    "COMMIT"
    "CREATE"
    "DECLARE"
    "DEFINE"
    "DELETE"
    "DISCARD"
    "DO"
    "DROP"
    "EVALUATE"
    "EXPLAIN"
    "EXPORT"
    "GRANT"
    "IMPORT"
    "INSERT"
    "PRAGMA"
    "PROCESS"
    "REDUCE"
    "REPLACE"
    "RESTORE"
    "REVOKE"
    "ROLLBACK"
    "SELECT"
    "SHOW"
    "UPDATE"
    "UPSERT"
    "USE"
    "VALUES"
  ]) @keyword.statement

(keyword
  [
    "AND"
    "BETWEEN"
    "GLOB"
    "ILIKE"
    "IN"
    "IS"
    "LIKE"
    "NOT"
    "OR"
    "REGEXP"
    "RLIKE"
    "XOR"
  ]) @keyword.operator

(keyword
  [
    "CASE"
    "ELSE"
    "END"
    "IF"
    "THEN"
    "WHEN"
  ]) @keyword.conditional

(keyword
  "RETURN") @keyword.return

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#match? @function.builtin "^(?i)(as_table|asdict|aslist|asset|asstruct|astuple|avg|bool_and|bool_or|coalesce|count|count_if|countdistinctestimate|currentutcdate|currentutcdatetime|currentutctimestamp|ensure|evaluateexpr|filecontent|filepath|find|greatest|if|json_exists|json_query|json_value|just|least|len|length|likely|listhas|listlength|max|max_by|min|min_by|nanvl|nothing|percentile|random|randomnumber|randomuuid|some|substring|sum|sum_if|tablename|tablerow|tablepath|unwrap|untag|variant)$"))

; The name of a module before ::, as in String::Length(s).
((identifier) @module
  .
  "::")

(member
  (identifier) @variable.member)

; The name of a column comes first in an element of a group, as in (a, b),
; and a type can come after it, as in (id Uint64).
(list
  (element
    .
    (identifier) @variable.member))

(element
  .
  (identifier)
  .
  (identifier) @type
  (#not-match? @type "^(?i)(bool|bytes|callable|date|date32|datetime|datetime64|decimal|dict|double|dynumber|emptydict|emptylist|enum|float|flow|int8|int16|int32|int64|interval|interval64|json|jsondocument|list|optional|resource|set|stream|string|struct|tagged|text|timestamp|timestamp64|tuple|tzdate|tzdatetime|tztimestamp|uint8|uint16|uint32|uint64|utf8|uuid|variant|void|yson)$"))

; The type of CAST(x AS Int32) and of DECLARE $p AS Int32.
((keyword
  "AS")
  .
  (identifier) @type.builtin
  (#match? @type.builtin "^(?i)(bool|bytes|callable|date|date32|datetime|datetime64|decimal|dict|double|dynumber|emptydict|emptylist|enum|float|flow|int8|int16|int32|int64|interval|interval64|json|jsondocument|list|optional|resource|set|stream|string|struct|tagged|text|timestamp|timestamp64|tuple|tzdate|tzdatetime|tztimestamp|uint8|uint16|uint32|uint64|utf8|uuid|variant|void|yson)$"))

; The key of a struct, as in <|a: 1|>, and of a dict, as in {'a': 1}.
(object
  (element
    .
    (identifier) @property
    .
    ":"))

; The name of a table or of another object after the keyword that names it,
; with its cluster before a dot.
((keyword
  [
    "EXISTS"
    "FROM"
    "INTO"
    "JOIN"
    "TABLE"
    "TABLESTORE"
    "TOPIC"
    "UPDATE"
    "VIEW"
  ])
  .
  (identifier) @type)

((keyword
  [
    "EXISTS"
    "FROM"
    "INTO"
    "JOIN"
    "TABLE"
    "TABLESTORE"
    "TOPIC"
    "UPDATE"
    "VIEW"
  ])
  .
  (identifier) @module
  .
  (member
    (identifier) @type))

((keyword
  "USE")
  .
  (identifier) @module)
