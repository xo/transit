# x86 in the syntax of AT&T.
# <- comment
#include <asm.h>
# <- keyword.import
#         ^ string
#define SIZE 4
# <- keyword.directive
#       ^ constant
#            ^ number
    .section .rodata,"a",@progbits
    # <- keyword.directive
    #        ^ string.special
    #               ^ punctuation.delimiter
    #                ^ string
    #                    ^ type
msg: .ascii "hi\n", 'a'
# <- label
#           ^ string
#              ^ string.escape
#                   ^ character
    .equ LEN, . - msg
    #    ^ constant
    #         ^ variable.builtin
    #           ^ operator
    #             ^ variable
end = . + 1
# <- constant
#   ^ operator
#     ^ variable.builtin
. = 0x100
# <- variable.builtin
    movq $1, %rax       # one
    # <- function
    #    ^ number
    #        ^ variable.builtin
    #                   ^ comment
    movq $msg, 8(%rip); nop
    #    ^ variable
    #          ^ number
    #           ^ punctuation.bracket
    #                 ^ punctuation.delimiter
    #                   ^ function
    call puts@PLT
    #    ^ variable
    rep movsb
    # <- keyword.modifier
    #   ^ function
1:  jmp 1b
# <- label
#   ^ function
#       ^ label
    mov eax, dword ptr [rbp - 8]
    #   ^ variable.builtin
    #        ^ type.builtin
    #              ^ keyword.operator
    #                   ^ variable.builtin
    li $t0, 1
    #  ^ variable.builtin
.include "a.s"
# <- keyword.import
.if LEN
# <- keyword.conditional
.endif
.rept 4
# <- keyword.repeat
.endr
