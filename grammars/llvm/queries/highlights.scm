; The highlights of the small LLVM IR grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The nodes instruction, keyword, type and constant hold an anonymous node
; with the word itself, so a pattern such as (keyword "type") finds one word.
; When two patterns capture one node, the last one counts, so a pattern for a
; place comes after the pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(number) @number

(operator) @operator

[
  ","
  ":"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
  "<"
  ">"
  "<{"
  "}>"
] @punctuation.bracket

"!" @punctuation.special

; A word that the grammar does not know is most often an attribute, such as
; nounwind.
(identifier) @attribute

; The constants of the debug information, such as DW_LANG_C11 and FullDebug.
((identifier) @constant
  (#match? @constant "^[A-Z]"))

(instruction) @keyword

(instruction
  "ret") @keyword.return

(instruction
  [
    "br"
    "indirectbr"
    "select"
    "switch"
  ]) @keyword.conditional

(instruction
  [
    "catchpad"
    "catchret"
    "catchswitch"
    "cleanuppad"
    "cleanupret"
    "invoke"
    "landingpad"
    "resume"
    "unreachable"
  ]) @keyword.exception

(keyword) @keyword.modifier

(keyword
  [
    "alias"
    "asm"
    "attributes"
    "comdat"
    "constant"
    "datalayout"
    "global"
    "ifunc"
    "module"
    "source_filename"
    "target"
    "triple"
    "uselistorder"
    "uselistorder_bb"
  ]) @keyword

(keyword
  "type") @keyword.type

(keyword
  [
    "declare"
    "define"
  ]) @keyword.function

(keyword
  [
    "eq"
    "ne"
    "oeq"
    "oge"
    "ogt"
    "ole"
    "olt"
    "one"
    "ord"
    "sge"
    "sgt"
    "sle"
    "slt"
    "to"
    "ueq"
    "uge"
    "ugt"
    "ule"
    "ult"
    "une"
    "uno"
    "x"
  ]) @keyword.operator

(type) @type.builtin

(constant) @constant.builtin

(constant
  [
    "false"
    "true"
  ]) @boolean

(global_name) @variable.global

(local_name) @variable

(metadata_name) @constant

(debug_record) @function.builtin

(attribute_group) @attribute

(summary_entry) @constant

(comdat_name) @constant

(label) @label

(field_name) @property

; The name of a type, as in %struct.point or %pair = type { i32, i32 }.
((local_name) @type
  (#match? @type "^%\"?(struct|class|union|enum)\\."))

((local_name) @type
  .
  (operator
    "=")
  .
  (keyword
    "type"))

; A name before a group in parentheses is a function, as in
; call i32 @f(i32 1).
((global_name) @function.call
  .
  (list))

((global_name) @function.builtin
  (#match? @function.builtin "^@llvm\\."))

(function
  name: (global_name) @function)

((function
  name: (global_name) @function.builtin)
  (#match? @function.builtin "^@llvm\\."))

(function
  parameters: (list
    (local_name) @variable.parameter))

; The label of a jump, as in label %exit, and the label of a pair of phi, as
; in [ %a, %entry ].
((type
  "label")
  .
  (local_name) @label)

(array
  ","
  .
  (local_name) @label
  .
  "]")

; A metadata node with fields, as in !DILocation(line: 1).
((metadata_name) @type
  .
  (list))

; The kind of an attached metadata node, as in !dbg !7, and a named metadata
; node, as in !llvm.module.flags.
((metadata_name) @attribute
  (#match? @attribute "^![a-z]"))
