# x86 in the syntax of AT&T.
# <- comment
    .globl main
    # <- keyword.directive
    #      ^ variable
main:
# <- label
    movq $1, %rax       # one
    # <- function
    #    ^ number
    #        ^ variable.builtin
    #                   ^ comment
    leaq msg(%rip), %rsi
    #    ^ variable
    #       ^ punctuation.bracket
    #        ^ variable.builtin
    call puts@PLT
    #    ^ variable
1:  jmp 1b
# <- label
#   ^ function
#       ^ number
#include <stdio.h>
# <- keyword.directive
#         ^ string
