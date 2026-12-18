; The highlights of the small XML grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt. When two patterns
; capture one node, the last one counts.

(comment) @comment

(cdata) @markup.raw

(tag_name) @tag

(namespace) @module

(attribute_name) @attribute

(attribute_value) @string

[
  (entity_reference)
  (character_reference)
] @character.special

(parameter_reference) @constant

(processing_instruction) @embedded

(processing_instruction
  (target) @keyword)

(xml_declaration
  "xml" @keyword)

(doctype
  "DOCTYPE" @keyword)

; The name of the root element.
(doctype
  (name) @type)

(declaration
  [
    "ELEMENT"
    "ATTLIST"
    "ENTITY"
    "NOTATION"
  ] @keyword)

; The name that a declaration declares.
(declaration
  .
  (name) @type)

(keyword) @keyword

(string) @string

"=" @operator

[
  "|"
  ","
  "*"
  "+"
  "?"
  "%"
] @operator

":" @punctuation.delimiter

[
  "<"
  ">"
  "</"
  "/>"
  "<?"
  "?>"
  "<!"
] @punctuation.bracket

[
  "("
  ")"
  "["
  "]"
] @punctuation.bracket
