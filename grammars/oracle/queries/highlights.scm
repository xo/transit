; The highlights of the Oracle grammar. xo wrote this file (D113, D155). It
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

(parameter) @variable.parameter

(directive) @keyword.directive

[
  (operator)
  "%"
  "@"
] @operator

[
  "<<"
  ">>"
] @punctuation.special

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

; The types of Oracle are identifiers.
((identifier) @type.builtin
  (#match? @type.builtin "^(?i)(bfile|binary_double|binary_float|binary_integer|blob|boolean|char|clob|date|dec|decimal|double|float|int|integer|interval|json|long|nchar|nclob|number|numeric|nvarchar2|pls_integer|raw|real|rowtype|simple_integer|smallint|timestamp|urowid|varchar|varchar2|vector|xmltype)$"))

(keyword) @keyword

(keyword
  [
    "ALTER"
    "ANALYZE"
    "AUDIT"
    "COMMIT"
    "CREATE"
    "DELETE"
    "DROP"
    "EXPLAIN"
    "FLASHBACK"
    "GRANT"
    "INSERT"
    "LOCK"
    "MERGE"
    "NOAUDIT"
    "PURGE"
    "RENAME"
    "REVOKE"
    "ROLLBACK"
    "SAVEPOINT"
    "SELECT"
    "TRUNCATE"
    "UPDATE"
  ]) @keyword.statement

(keyword
  [
    "AND"
    "ANY"
    "BETWEEN"
    "EXISTS"
    "IN"
    "IS"
    "LIKE"
    "NOT"
    "OR"
    "PRIOR"
  ]) @keyword.operator

(keyword
  [
    "CASE"
    "ELSE"
    "ELSIF"
    "IF"
    "THEN"
    "WHEN"
  ]) @keyword.conditional

(keyword
  [
    "EXIT"
    "FOR"
    "FORALL"
    "LOOP"
    "WHILE"
  ]) @keyword.repeat

(keyword
  [
    "RETURN"
    "RETURNING"
  ]) @keyword.return

(keyword
  [
    "EXCEPTION"
    "RAISE"
  ]) @keyword.exception

(keyword
  [
    "FUNCTION"
    "PROCEDURE"
  ]) @keyword.function

; The pseudocolumns and the functions with no parentheses.
(keyword
  [
    "LEVEL"
    "ROWID"
    "ROWNUM"
    "SYSDATE"
    "SYSTIMESTAMP"
    "UID"
    "USER"
  ]) @variable.builtin

; TYPE is an identifier, because a column can have the name type (D125).
; It is a keyword at the start of a declaration and after CREATE.
(statement
  .
  (identifier) @keyword
  (#match? @keyword "^(?i)type$"))

((keyword
  [
    "CREATE"
    "REPLACE"
  ])
  .
  (identifier) @keyword
  (#match? @keyword "^(?i)type$"))

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#match? @function.builtin "^(?i)(abs|add_months|avg|cast|ceil|coalesce|concat|count|current_date|current_timestamp|decode|dense_rank|extract|first_value|floor|greatest|initcap|instr|json_array|json_arrayagg|json_object|json_query|json_table|json_value|lag|last_day|last_value|lead|least|length|listagg|lower|lpad|ltrim|max|median|min|mod|months_between|nullif|nvl|nvl2|rank|regexp_instr|regexp_like|regexp_replace|regexp_substr|replace|round|row_number|rpad|rtrim|sign|sqrt|stddev|substr|sum|sys_guid|to_char|to_clob|to_date|to_number|to_timestamp|translate|trim|trunc|upper|variance|xmlagg|xmlelement)$"))

(member
  (identifier) @variable.member)

(member
  (call
    name: (identifier) @function.call))

; The name of a column comes first in an element of a group, as in (id
; NUMBER) and (a, b), and a type can come after it.
(list
  (element
    .
    (identifier) @variable.member
    (#not-match? @variable.member "^(?i)(bfile|binary_double|binary_float|binary_integer|blob|boolean|char|clob|date|dec|decimal|double|float|int|integer|interval|json|long|nchar|nclob|number|numeric|nvarchar2|pls_integer|raw|real|rowtype|simple_integer|smallint|timestamp|urowid|varchar|varchar2|vector|xmltype)$")))

(element
  .
  (identifier)
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ]
  (#not-match? @type "^(?i)(bfile|binary_double|binary_float|binary_integer|blob|boolean|char|clob|date|dec|decimal|double|float|int|integer|interval|json|long|nchar|nclob|number|numeric|nvarchar2|pls_integer|raw|real|rowtype|simple_integer|smallint|timestamp|urowid|varchar|varchar2|vector|xmltype)$"))

; A type with a size, as in VARCHAR2(10).
((call
  name: (identifier) @type.builtin)
  (#match? @type.builtin "^(?i)(char|decimal|float|interval|nchar|number|numeric|nvarchar2|raw|timestamp|urowid|varchar|varchar2|vector)$"))

; The type of CAST(x AS NUMBER).
(call
  (element
    (keyword
      "AS")
    .
    (identifier) @type
    (#not-match? @type "^(?i)(bfile|binary_double|binary_float|binary_integer|blob|boolean|char|clob|date|dec|decimal|double|float|int|integer|interval|json|long|nchar|nclob|number|numeric|nvarchar2|pls_integer|raw|real|rowtype|simple_integer|smallint|timestamp|urowid|varchar|varchar2|vector|xmltype)$")))

; The name of a table, a view or another object after the keyword that
; names it, with its schema before a dot.
((keyword
  [
    "EXISTS"
    "FROM"
    "INDEX"
    "INTO"
    "JOIN"
    "SEQUENCE"
    "SYNONYM"
    "TABLE"
    "TRIGGER"
    "UPDATE"
    "VIEW"
  ])
  .
  (identifier) @type)

((keyword
  [
    "EXISTS"
    "FROM"
    "INDEX"
    "INTO"
    "JOIN"
    "SEQUENCE"
    "SYNONYM"
    "TABLE"
    "TRIGGER"
    "UPDATE"
    "VIEW"
  ])
  .
  (identifier) @module
  .
  (member
    (identifier) @type))

; The name of a procedure, a function or a package after the keyword that
; names it.
((keyword
  [
    "BODY"
    "FUNCTION"
    "PACKAGE"
    "PROCEDURE"
  ])
  .
  [
    (identifier) @function
    (call
      name: (identifier) @function)
  ])

((keyword
  [
    "BODY"
    "FUNCTION"
    "PACKAGE"
    "PROCEDURE"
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

; An attribute after %, as in %TYPE, %ROWTYPE and SQL%ROWCOUNT. An anchor
; does not see the anonymous node %, so these patterns come last.
(_
  "%"
  .
  (identifier) @attribute.builtin)

; A label, as in <<main_loop>>.
(_
  "<<"
  .
  (identifier) @label)

; A database link after @, as in t@remote.
(_
  "@"
  .
  (identifier) @module)
