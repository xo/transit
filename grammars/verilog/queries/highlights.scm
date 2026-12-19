; The highlights of the small grammar of Verilog and SystemVerilog. xo wrote
; this file (D145). It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; declaration from the order of the items. A node keyword holds an
; anonymous node with the name of the keyword, so a pattern such as
; (keyword "module") finds one keyword. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

(number) @number

[
  (operator)
  "#"
  "@"
] @operator

[
  ","
  ";"
  ":"
  "."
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

; A name in capitals is a constant or a parameter, as in WIDTH.
((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]+$"))

(system_name) @function.builtin

; A macro, as in `WIDTH, and a compiler directive, as in `timescale.
(directive) @constant.macro

((directive) @keyword.directive
  (#any-of? @keyword.directive
    "`begin_keywords" "`celldefine" "`default_nettype" "`else" "`elsif"
    "`end_keywords" "`endcelldefine" "`endif" "`ifdef" "`ifndef" "`include"
    "`line" "`nounconnected_drive" "`pragma" "`resetall" "`timescale"
    "`unconnected_drive" "`undef" "`undefineall"))

(define) @keyword.directive

(keyword) @keyword

(keyword
  "return") @keyword.return

(keyword
  [
    "case"
    "casex"
    "casez"
    "else"
    "endcase"
    "if"
    "priority"
    "randcase"
    "unique"
    "unique0"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "do"
    "for"
    "foreach"
    "forever"
    "repeat"
    "while"
  ]) @keyword.repeat

(keyword
  [
    "endfunction"
    "endtask"
    "function"
    "task"
  ]) @keyword.function

(keyword
  [
    "class"
    "endclass"
    "enum"
    "struct"
    "typedef"
    "union"
  ]) @keyword.type

(keyword
  [
    "export"
    "import"
    "include"
  ]) @keyword.import

(keyword
  [
    "fork"
    "join"
    "join_any"
    "join_none"
    "wait"
  ]) @keyword.coroutine

(keyword
  [
    "automatic"
    "const"
    "extern"
    "inout"
    "input"
    "local"
    "localparam"
    "negedge"
    "output"
    "packed"
    "parameter"
    "posedge"
    "protected"
    "pure"
    "rand"
    "randc"
    "ref"
    "signed"
    "static"
    "unsigned"
    "virtual"
  ]) @keyword.modifier

(keyword
  [
    "dist"
    "iff"
    "inside"
    "intersect"
    "throughout"
    "with"
    "within"
  ]) @keyword.operator

(keyword
  [
    "bit"
    "byte"
    "chandle"
    "event"
    "genvar"
    "int"
    "integer"
    "logic"
    "longint"
    "real"
    "realtime"
    "reg"
    "shortint"
    "shortreal"
    "string"
    "supply0"
    "supply1"
    "time"
    "tri"
    "tri0"
    "tri1"
    "triand"
    "trior"
    "trireg"
    "uwire"
    "var"
    "void"
    "wand"
    "wire"
    "wor"
  ]) @type.builtin

(keyword
  "null") @constant.builtin

(keyword
  [
    "super"
    "this"
  ]) @variable.builtin

(call
  name: (identifier) @function.call)

(call
  name: (system_name) @function.builtin)

(member
  (identifier) @property)

(member
  (call
    name: (identifier) @property))

; The name of a module, an interface, a program, a package or a primitive,
; as in module counter.
((keyword
  [
    "interface"
    "macromodule"
    "module"
    "package"
    "primitive"
    "program"
  ])
  .
  [
    (identifier) @module
    (call
      name: (identifier) @module)
  ])

; The name of a class and the class that it extends, as in
; class Packet extends Base.
((keyword
  [
    "class"
    "extends"
    "implements"
  ])
  .
  (identifier) @type)

; A name of a type, as in byte_t.
((identifier) @type
  (#match? @type "_t$"))

; The module of an instance, as in counter u0 (...) or counter #(4) u0 (...).
((identifier) @module
  .
  "#")

((identifier) @module
  .
  (identifier)
  .
  (list))

((identifier) @module
  .
  (call))

; A label, as in begin : count or endmodule : counter.
((keyword
  [
    "begin"
    "end"
    "endclass"
    "endfunction"
    "endinterface"
    "endmodule"
    "endpackage"
    "endprogram"
    "endtask"
    "fork"
    "join"
  ])
  .
  ":"
  .
  (identifier) @label)

; The name of a macro, as in `define WIDTH 8 or `define MAX(a, b) a.
((define)
  .
  (identifier) @constant.macro)

((define)
  .
  (call
    name: (identifier) @function.macro))

; The name of a function or a task, after its return type, if any, as in
; function void show() or task automatic run(input int n). The patterns come
; last, because the pattern of an instance also finds a return type and the
; name after it.
((keyword
  [
    "function"
    "task"
  ])
  .
  (call
    name: (identifier) @function))

((keyword
  [
    "function"
    "task"
  ])
  .
  [
    (keyword)
    (identifier) @type
    (array)
  ]
  .
  (call
    name: (identifier) @function))

((keyword
  [
    "function"
    "task"
  ])
  .
  (keyword)
  .
  [
    (keyword)
    (identifier) @type
    (array)
  ]
  .
  (call
    name: (identifier) @function))
