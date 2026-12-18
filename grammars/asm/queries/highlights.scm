; The highlights of the small grammar of assembly language. xo wrote this
; file (D145). It uses only the capture names of styles/captures.txt.
;
; The grammar does not know the instructions or the registers of a
; processor, so the patterns find the registers and the directives that do
; not start with a dot by their names. When two patterns capture one node,
; the last one counts, so a pattern for a name comes after the pattern for
; the node.

(comment) @comment

(string) @string

(number) @number

(immediate) @number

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
] @punctuation.bracket

(label) @label

(mnemonic) @function

(directive_name) @keyword.directive

(preproc_name) @keyword.directive

(macro_parameter) @variable.parameter

(location_counter) @variable.builtin

(register) @variable.builtin

(operand
  (identifier) @variable)

(memory
  (identifier) @variable)

(list
  (identifier) @variable)

; The registers of x86, of ARM and of RISC-V, without the % of AT&T.
((operand
  (identifier) @variable.builtin)
  (#match? @variable.builtin "^(?i)([re]?[a-d]x|[a-d][lh]|[re]?[sd]i|[sd]il|[re]?[sb]p|[sb]pl|r([0-9]|1[0-5])[dwb]?|[re]?ip|[c-gs]s|[xyz]mm([0-9]|[12][0-9]|3[01])|cr[0-8]|dr[0-7]|st[0-7]?|k[0-7]|[xw]([0-9]|[12][0-9]|30)|[xw]zr|wsp|lr|pc|fp|zero|ra|gp|tp|t[0-6]|s([0-9]|1[01])|a[0-7]|f([0-9]|[12][0-9]|3[01])|f[ast]([0-9]|1[01])|[vqdshb]([0-9]|[12][0-9]|3[01]))$"))

((memory
  (identifier) @variable.builtin)
  (#match? @variable.builtin "^(?i)([re]?[a-d]x|[a-d][lh]|[re]?[sd]i|[sd]il|[re]?[sb]p|[sb]pl|r([0-9]|1[0-5])[dwb]?|[re]?ip|[c-gs]s|[xyz]mm([0-9]|[12][0-9]|3[01])|cr[0-8]|dr[0-7]|st[0-7]?|k[0-7]|[xw]([0-9]|[12][0-9]|30)|[xw]zr|wsp|lr|pc|fp|zero|ra|gp|tp|t[0-6]|s([0-9]|1[01])|a[0-7]|f([0-9]|[12][0-9]|3[01])|f[ast]([0-9]|1[01])|[vqdshb]([0-9]|[12][0-9]|3[01]))$"))

((list
  (identifier) @variable.builtin)
  (#match? @variable.builtin "^(?i)(r([0-9]|1[0-5])|[xw]([0-9]|[12][0-9]|30)|sp|lr|pc|fp|[vqdshb]([0-9]|[12][0-9]|3[01])|k[0-7])$"))

; The size of a memory operand and the words of Intel syntax, as in
; qword ptr [rax].
((operand
  (identifier) @type.builtin)
  (#match? @type.builtin "^(?i)(byte|[dqtoxyz]?word|xmmword|ymmword|zmmword|tbyte|real[48])$"))

((operand
  (identifier) @keyword)
  (#match? @keyword "^(?i)(ptr|offset|rel|abs|short|near|far|seg|wrt)$"))

; The directives of NASM and of MASM that do not start with a dot, as in
; section .text, global _start and msg db "a".
((mnemonic) @keyword.directive
  (#match? @keyword.directive "^(?i)(section|segment|global|globl|extern|bits|use16|use32|use64|default|align|alignb|org|cpu|db|dw|dd|dq|dt|do|dy|dz|resb|resw|resd|resq|rest|reso|resy|resz|incbin|equ|times|struc|endstruc|istruc|iend|at|proc|endp|ends|end|include|includelib|assume|public|extrn|macro|endm|model)$"))

(instruction
  mnemonic: (mnemonic) @label
  .
  (operand
    .
    (identifier) @keyword.directive)
  (#match? @keyword.directive "^(?i)(db|dw|dd|dq|dt|do|dy|dz|resb|resw|resd|resq|rest|reso|resy|resz|equ|times|proc|endp|segment|ends|struc|macro)$"))

; The name of a macro, as in %macro name 1 or .macro name arg.
((preproc
  name: (preproc_name) @keyword.directive
  (operand
    .
    (identifier) @function.macro))
  (#match? @keyword.directive "^%i?macro$"))

((directive
  name: (directive_name) @keyword.directive
  (operand
    .
    (identifier) @function.macro))
  (#eq? @keyword.directive ".macro"))

; The file of #include <file>, as a string.
((preproc
  name: (preproc_name) @keyword.directive
  (operand
    (identifier) @string))
  (#eq? @keyword.directive "#include"))
