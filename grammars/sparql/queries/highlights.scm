; The highlights of the SPARQL grammar. xo wrote this file (D113, D168),
; because the repository of the grammar has no queries. It uses only the
; capture names of styles/captures.txt.
;
; A keyword of SPARQL can have any case, and the grammar names its node in
; upper case, so a pattern such as "SELECT" finds each form. When two patterns
; capture one node, the last one counts, so a pattern for a place comes after
; the pattern for the node.

(comment) @comment

(string) @string

(echar) @string.escape

(lang_tag) @attribute

[
  (integer)
  (decimal)
  (double)
] @number

(boolean_literal) @boolean

"UNDEF" @constant.builtin

(var) @variable

(blank_node_label) @label

(iri_reference) @string.special.url

; A name with a prefix, as in foaf:name. The place of the name gives its
; color: a predicate is a property, and the class after the keyword a and the
; type of a literal are types.
(pn_prefix) @module

(pn_local) @constant

(path_element
  (prefixed_name
    (pn_local) @property))

(path_one_in_property_set
  (prefixed_name
    (pn_local) @property))

; In a template, as in INSERT DATA and CONSTRUCT, a predicate is not a path.
(property
  (prefixed_name
    (pn_local) @property))

(property
  [
    "a"
    (path_element
      "a")
  ]
  (object_list
    (prefixed_name
      (pn_local) @type)))

(rdf_literal
  datatype: (prefixed_name
    (pn_local) @type))

(function_call
  identifier: (prefixed_name
    (pn_local) @function.call))

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
  (nil)
  (anon)
] @punctuation.bracket

[
  ","
  "."
  ";"
] @punctuation.delimiter

(namespace
  ":" @punctuation.delimiter)

[
  "!"
  "&&"
  "*"
  "+"
  "-"
  "/"
  "="
  ">="
  "<="
  "^"
  "^^"
  "|"
  "||"
  (path_mod)
] @operator

; The signs < and > are also the ends of an IRI, so only an expression gives
; them the color of an operator.
(binary_expression
  [
    "<"
    ">"
  ] @operator)

[
  "a"
  "AS"
  "BASE"
  "BIND"
  "BY"
  "DEFAULT"
  "FILTER"
  "FROM"
  "GRAPH"
  "GROUP"
  "HAVING"
  "INTO"
  "LIMIT"
  "MINUS"
  "OFFSET"
  "OPTIONAL"
  "ORDER"
  "PREFIX"
  "SEPARATOR"
  "SERVICE"
  "TO"
  "UNION"
  "USING"
  "VALUES"
  "WHERE"
  "WITH"
] @keyword

[
  "ADD"
  "ASK"
  "CLEAR"
  "CONSTRUCT"
  "COPY"
  "CREATE"
  "DELETE"
  "DELETE DATA"
  "DELETE WHERE"
  "DESCRIBE"
  "DROP"
  "INSERT"
  "INSERT DATA"
  "LOAD"
  "MOVE"
  "SELECT"
] @keyword.statement

[
  "ALL"
  "ASC"
  "DESC"
  "DISTINCT"
  "NAMED"
  "REDUCED"
  "SILENT"
] @keyword.modifier

[
  "EXISTS"
  "IN"
  "NOT"
] @keyword.operator

[
  "ABS"
  "AVG"
  "BNODE"
  "BOUND"
  "CEIL"
  "COALESCE"
  "CONCAT"
  "CONTAINS"
  "COUNT"
  "DATATYPE"
  "DAY"
  "ENCODE_FOR_URI"
  "FLOOR"
  "GROUP_CONCAT"
  "HOURS"
  "IF"
  "IRI"
  "LANG"
  "LANGMATCHES"
  "LCASE"
  "MAX"
  "MD5"
  "MIN"
  "MINUTES"
  "MONTH"
  "NOW"
  "RAND"
  "REGEX"
  "REPLACE"
  "ROUND"
  "SAMPLE"
  "SECONDS"
  "SHA1"
  "SHA256"
  "SHA384"
  "SHA512"
  "STR"
  "STRAFTER"
  "STRBEFORE"
  "STRDT"
  "STRENDS"
  "STRLANG"
  "STRLEN"
  "STRSTARTS"
  "STRUUID"
  "SUBSTR"
  "SUM"
  "TIMEZONE"
  "TZ"
  "UCASE"
  "URI"
  "UUID"
  "YEAR"
  "isBLANK"
  "isIRI"
  "isLITERAL"
  "isNUMERIC"
  "isURI"
  "sameTerm"
] @function.builtin
