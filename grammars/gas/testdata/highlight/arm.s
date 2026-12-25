@ ARM, ARM64 and RISC-V.
@ <- comment
    ldr r0, [r1, #4]!   @ load
    @ <- function
    @   ^ variable.builtin
    @        ^ variable.builtin
    @            ^ number
    @               ^ operator
    @                   ^ comment
    push {r4, lr}
    @    ^ punctuation.bracket
    @     ^ variable.builtin
    mov r0, r1, lsl #2
    @           ^ keyword.operator
    add x0, x1, #:lo12:sym  // ARM64
    @   ^ variable.builtin
    @           ^ variable
    @                       ^ comment
    ld1 {v0.4s}, [x0]
    @    ^ variable.builtin
    .type main, %function
    @     ^ variable
    @           ^ type
.L1: ret ; Load it
@ <- label
@    ^ function
@        ^ comment
    lui a0, %hi(sym)
    @       ^ function.builtin
    @           ^ variable
.macro inc reg
@ <- keyword.directive
@      ^ function.macro
    addi \reg, \reg, 1
    @    ^ variable.parameter
.endm
