; The highlights of the small VHDL grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword in lower case, so a pattern
; such as (keyword "entity") finds one keyword in any case. A name matches
; in any case too, so a pattern that finds a name by its text starts its
; regular expression with (?i). When two patterns capture one node, the
; last one counts, so a pattern for a place comes after the pattern for the
; node.

(comment) @comment

(string) @string

[
  (bit_string)
  (number)
] @number

(character) @character

(attribute) @attribute

(operator) @operator

[
  ","
  ";"
  ":"
  "."
] @punctuation.delimiter

[
  "("
  ")"
] @punctuation.bracket

(identifier) @variable

(keyword) @keyword

(keyword
  "return") @keyword.return

(keyword
  [
    "case"
    "else"
    "elsif"
    "if"
    "select"
    "then"
    "when"
  ]) @keyword.conditional

(keyword
  [
    "exit"
    "for"
    "loop"
    "next"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "function"
    "procedure"
  ]) @keyword.function

(keyword
  [
    "array"
    "record"
    "subtype"
    "type"
    "units"
  ]) @keyword.type

(keyword
  [
    "library"
    "use"
  ]) @keyword.import

(keyword
  [
    "abs"
    "and"
    "mod"
    "nand"
    "nor"
    "not"
    "or"
    "rem"
    "rol"
    "ror"
    "sla"
    "sll"
    "sra"
    "srl"
    "xnor"
    "xor"
  ]) @keyword.operator

(keyword
  [
    "buffer"
    "constant"
    "file"
    "impure"
    "in"
    "inout"
    "linkage"
    "out"
    "pure"
    "shared"
    "signal"
    "variable"
  ]) @keyword.modifier

(keyword
  [
    "assert"
    "report"
    "severity"
  ]) @keyword.exception

(keyword
  "null") @constant.builtin

(call
  name: (identifier) @function.call)

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @function.call))

; A name in capitals is a constant or a generic, as in WIDTH.
((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

((identifier) @boolean
  (#match? @boolean "^(?i)(true|false)$"))

; The type of a declaration, after : and the mode of a port, as in
; q : out unsigned(7 downto 0) or signal s : std_logic.
((keyword
  [
    "buffer"
    "in"
    "inout"
    "linkage"
    "out"
  ])
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

((identifier)
  .
  ":"
  .
  [
    (identifier) @type
    (call
      name: (identifier) @type)
  ])

; The types and the functions of the standard packages, such as std_logic
; and rising_edge.
((identifier) @type.builtin
  (#match? @type.builtin
    "^(?i)(bit|bit_vector|boolean|boolean_vector|character|integer|integer_vector|line|natural|positive|real|real_vector|severity_level|signed|std_logic|std_logic_vector|std_ulogic|std_ulogic_vector|string|text|time|time_vector|unsigned)$"))

(call
  name: (identifier) @type.builtin
  (#match? @type.builtin
    "^(?i)(bit_vector|signed|std_logic_vector|std_ulogic_vector|string|unsigned)$"))

(call
  name: (identifier) @function.builtin
  (#match? @function.builtin
    "^(?i)(falling_edge|resize|rising_edge|shift_left|shift_right|to_integer|to_signed|to_unsigned|to_stdlogicvector|to_bitvector|to_string|to_hstring|now|minimum|maximum)$"))

; The name of a design unit, as in entity counter, package body util or
; architecture rtl of counter, and the name after end, as in
; end entity counter.
((keyword
  [
    "body"
    "component"
    "configuration"
    "context"
    "entity"
    "library"
    "package"
    "use"
  ])
  .
  (identifier) @module)

((keyword
  "architecture")
  .
  (identifier) @module
  .
  (keyword
    "of")
  .
  (identifier) @module)

((keyword
  "end")
  .
  (identifier) @module)

((keyword
  "end")
  .
  (keyword
    [
      "architecture"
      "component"
      "configuration"
      "context"
      "entity"
      "package"
    ])
  .
  (identifier) @module)

; A label, as in p1: process or u0: entity work.reg, and the label after
; end, as in end process p1.
((identifier) @label
  .
  ":"
  .
  (keyword
    [
      "assert"
      "block"
      "case"
      "component"
      "configuration"
      "entity"
      "for"
      "if"
      "postponed"
      "process"
      "while"
      "with"
    ]))

; An instance of a component, as in u1: reg port map (...).
((identifier) @label
  .
  ":"
  .
  (identifier) @module
  .
  (keyword
    [
      "generic"
      "port"
    ]))

((keyword
  "end")
  .
  (keyword
    [
      "block"
      "case"
      "generate"
      "if"
      "loop"
      "process"
    ])
  .
  (identifier) @label)

; The name of a type, as in type state_t is (idle, run).
((keyword
  [
    "subtype"
    "type"
  ])
  .
  (identifier) @type.definition)

; The name of a function or a procedure, as in function add(a : integer).
((keyword
  [
    "function"
    "procedure"
  ])
  .
  [
    (identifier) @function
    (call
      name: (identifier) @function)
  ])
