; The highlights of the small Fortran grammar. xo wrote this file (D145).
; It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as
; (keyword "subroutine") finds one keyword. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(preproc) @keyword.directive

(string) @string

(number) @number

(boolean) @boolean

(operator) @operator

(continuation) @punctuation.special

[
  ","
  ";"
  "%"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "(/"
  "/)"
] @punctuation.bracket

(identifier) @variable

(keyword) @keyword

(keyword
  [
    "function"
    "subroutine"
    "procedure"
    "endfunction"
    "endsubroutine"
    "endprocedure"
  ]) @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "if"
    "then"
    "else"
    "elseif"
    "endif"
    "select"
    "case"
    "endselect"
    "where"
    "elsewhere"
    "endwhere"
  ]) @keyword.conditional

(keyword
  [
    "do"
    "enddo"
    "while"
    "concurrent"
    "forall"
    "endforall"
    "cycle"
    "exit"
    "continue"
  ]) @keyword.repeat

(keyword
  [
    "use"
    "only"
    "include"
    "import"
  ]) @keyword.import

(keyword
  [
    "program"
    "endprogram"
    "module"
    "endmodule"
    "submodule"
    "endsubmodule"
    "type"
    "endtype"
    "class"
    "interface"
    "endinterface"
    "enum"
  ]) @keyword.type

(keyword
  [
    "allocatable"
    "asynchronous"
    "contiguous"
    "deferred"
    "dimension"
    "elemental"
    "external"
    "impure"
    "in"
    "inout"
    "intent"
    "intrinsic"
    "non_overridable"
    "nopass"
    "optional"
    "out"
    "parameter"
    "pass"
    "pointer"
    "private"
    "protected"
    "public"
    "pure"
    "recursive"
    "save"
    "target"
    "volatile"
    "abstract"
  ]) @keyword.modifier

(keyword
  [
    "integer"
    "real"
    "double"
    "precision"
    "complex"
    "character"
    "logical"
  ]) @type.builtin

(component
  (identifier) @variable.member)

(call
  name: (identifier) @function.call)

(component
  (call
    name: (identifier) @function.method.call))

; The intrinsic procedures.
((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "abs" "achar" "acos" "adjustl" "adjustr" "aimag" "all" "allocated"
    "any" "asin" "associated" "atan" "atan2" "ceiling" "char" "cmplx"
    "conjg" "cos" "cosh" "count" "cpu_time" "date_and_time" "dble"
    "dot_product" "epsilon" "exp" "floor" "huge" "iachar" "ichar" "index"
    "int" "kind" "lbound" "len" "len_trim" "log" "log10" "matmul" "max"
    "maxval" "merge" "min" "minval" "mod" "modulo" "nint" "norm2" "present"
    "product" "random_number" "repeat" "reshape" "selected_int_kind"
    "selected_real_kind" "shape" "sign" "sin" "sinh" "size" "sqrt" "sum"
    "tan" "tanh" "tiny" "transpose" "trim" "ubound"))

; The name of a procedure or of a program unit, as in subroutine swap(a, b)
; or end function norm.
((keyword
  [
    "function"
    "subroutine"
    "procedure"
    "endfunction"
    "endsubroutine"
    "endprocedure"
  ])
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

((keyword
  [
    "program"
    "endprogram"
    "module"
    "endmodule"
    "submodule"
    "endsubmodule"
    "use"
  ])
  .
  (identifier) @module)

; The parameters of a procedure.
((keyword
  [
    "function"
    "subroutine"
  ])
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

; The variable of the result of a function, as in result(r).
((keyword
  "result")
  .
  (list
    (element
      .
      (identifier) @variable)))

; A call with no arguments, as in call finish.
((keyword
  "call")
  .
  (identifier) @function.call)

; A derived type, as in type(point), class(shape), type :: point or
; end type point.
((keyword
  [
    "type"
    "class"
    "extends"
  ])
  .
  (list
    (element
      .
      (identifier) @type)))

((keyword
  [
    "type"
    "endtype"
  ])
  .
  (identifier) @type)

(source_file
  (keyword
    "type")
  .
  (operator)
  .
  (identifier) @type)

; The label after go to or goto.
((keyword
  [
    "goto"
    "to"
  ])
  .
  (number) @label)
