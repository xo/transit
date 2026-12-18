@ ARM in the syntax of GNU as.
@ <- comment
    ldr r0, [r1, #4]!   @ load
    @ <- function
    @   ^ variable.builtin
    @        ^ variable.builtin
    @            ^ number
    @               ^ operator
    @                   ^ comment
    push {r4, lr}
    @     ^ variable.builtin
    @         ^ variable.builtin
    add x0, x1, #:lo12:sym  // ARM64
    @   ^ variable.builtin
    @           ^ number
    @                       ^ comment
.L1: ret
@ <- label
@    ^ function
/* RISC-V */ addi a0, zero, -1
@ <- comment
@            ^ function
@                 ^ variable.builtin
@                     ^ variable.builtin
.macro inc reg
@ <- keyword.directive
@      ^ function.macro
    addi \reg, \reg, 1
    @    ^ variable.parameter
.endm
