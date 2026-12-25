; The highlights of the small grammar of the GNU assembler. xo wrote this
; file (D145). It uses only the capture names of styles/captures.txt.
;
; The grammar does not know the instructions or the registers of a
; processor, so the patterns find the registers that have no % by their
; names. When two patterns capture one node, the last one counts, so a
; pattern for a name comes after the pattern for the node.

(comment) @comment

[
  (string)
  (system_lib_string)
] @string

(escape_sequence) @string.escape

(char) @character

(number) @number

(immediate) @number

(operator) @operator

"=" @operator

[
  ","
  ":"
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

(label) @label

(label_reference) @label

(mnemonic) @function

(directive_name) @keyword.directive

(preproc_name) @keyword.directive

(macro_parameter) @variable.parameter

(register) @variable.builtin

(identifier) @variable

; The address of the current line.
((identifier) @variable.builtin
  (#eq? @variable.builtin "."))

; The registers of ARM, ARM64 and RISC-V and those of x86 in the syntax of
; Intel.
((identifier) @variable.builtin
  (#match? @variable.builtin "^(?i)([re]?[a-d]x|[a-d][lh]|[re]?[sd]i|[sd]il|[re]?[sb]p|[sb]pl|r([0-9]|1[0-5])[dwb]?|[re]?ip|[c-gs]s|[xyz]mm([0-9]|[12][0-9]|3[01])|[xw]([0-9]|[12][0-9]|3[01])|[xw]zr|wsp|lr|pc|fp|sl|zero|ra|gp|tp|t[0-6]|s([0-9]|1[01])|a[0-7]|f([0-9]|[12][0-9]|3[01])|f[ast]([0-9]|1[01])|[vqdshbz]([0-9]|[12][0-9]|3[01])(\\.([0-9]*[bhsdq]))?|[ac]psr(_[a-z]+)?|[sd]p?sr(_[a-z0-9]+)?|[a-z]+_el[0-3]|m(status|tvec|epc|cause|hartid|ie|ip|scratch)|s(status|tvec|epc|cause|atp|scratch))$"))

; An immediate that is a name, as in $msg or #:lo12:msg.
((immediate) @variable
  (#match? @variable "^([$#][-+~]?[A-Za-z_.\\\\]|#:)"))

; A register of MIPS, as in $t0.
((immediate) @variable.builtin
  (#match? @variable.builtin "^\\$(zero|at|gp|sp|fp|ra|v[01]|a[0-3]|t[0-9]|s[0-8]|k[01]|f([0-9]|[12][0-9]|3[01]))$"))

; A relocation of RISC-V, as in %hi(sym).
((register) @function.builtin
  .
  (memory)
  (#match? @function.builtin "^%([a-z_]*(hi|lo)|tprel_add)(_[a-z]+)?$"))

; The type of a symbol or of a section, as in @function or %progbits.
((identifier) @type
  (#match? @type "^@(function|object|tls_object|common|notype|gnu_[a-z_]+|progbits|nobits|note|init_array|fini_array|preinit_array|unwind)$"))

((register) @type
  (#match? @type "^%(function|object|tls_object|common|notype|gnu_[a-z_]+|progbits|nobits|note|init_array|fini_array|preinit_array)$"))

; The size of a memory operand and the words of the syntax of Intel, as in
; qword ptr [rax].
((operand
  (identifier) @type.builtin)
  (#match? @type.builtin "^(?i)([dqtoxyz]?word|byte|[xyz]mmword|tbyte)$"))

((operand
  (identifier) @keyword.operator)
  (#match? @keyword.operator "^(?i)(ptr|offset|lsl|lsr|asr|ror|rrx|[us]xt[bhwx])$"))

; A prefix of x86 and the instruction after it, as in rep movsb.
((instruction
  mnemonic: (mnemonic) @keyword.modifier
  (operand
    .
    (identifier) @function))
  (#match? @keyword.modifier "^(lock|rep(e|ne|z|nz)?|notrack|bnd|data16)$"))

; The symbol of an assignment, as in size = . - msg.
(assignment
  name: (identifier) @constant)

((assignment
  name: (identifier) @variable.builtin)
  (#eq? @variable.builtin "."))

; The directives for conditions, repetitions and files.
((directive_name) @keyword.conditional
  (#match? @keyword.conditional "^\\.(if[a-z]*|else|elseif|endif)$"))

((directive_name) @keyword.repeat
  (#any-of? @keyword.repeat ".rept" ".irp" ".irpc" ".endr"))

((directive_name) @keyword.import
  (#any-of? @keyword.import ".include" ".incbin"))

; The name of a macro and its parameters, as in .macro name arg, req:req.
((directive
  name: (directive_name) @keyword.directive
  (operand
    .
    (identifier) @function.macro))
  (#eq? @keyword.directive ".macro"))

; The name of a section, as in .section .rodata.
((directive
  name: (directive_name) @keyword.directive
  .
  (operand
    .
    (identifier) @string.special))
  (#any-of? @keyword.directive ".section" ".pushsection"))

; The name of a constant, as in .equ SIZE, 4.
((directive
  name: (directive_name) @keyword.directive
  .
  (operand
    .
    (identifier) @constant .))
  (#any-of? @keyword.directive ".equ" ".set" ".equiv"))

; The name of a macro, as in #define SIZE 4.
((preproc
  name: (preproc_name) @keyword.directive
  .
  (operand
    .
    (identifier) @constant))
  (#match? @keyword.directive "^#[ \t]*(define|undef|ifn?def)$"))

((preproc_name) @keyword.import
  (#match? @keyword.import "^#[ \t]*include$"))
