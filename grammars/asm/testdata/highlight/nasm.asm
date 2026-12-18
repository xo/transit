; Hello in NASM.
; <- comment
section .data
; <- keyword.directive
;       ^ variable
msg db "Hello", 0xA
; <- label
;   ^ keyword.directive
;      ^ string
;               ^ number
len equ $ - msg
;       ^ variable.builtin
;         ^ operator
%define SYS_WRITE 1
; <- keyword.directive
section .text
global _start
; <- keyword.directive
_start:
; <- label
    mov rax, SYS_WRITE  ; write
    ; <- function
    ;   ^ variable.builtin
    ;        ^ variable
    ;                   ^ comment
    mov qword [rbp - 8], 0FFh
    ;   ^ type.builtin
    ;         ^ punctuation.bracket
    ;          ^ variable.builtin
    ;                    ^ number
    times 510 - ($ - $$) db 0
    ; <- keyword.directive
    ;                    ^ variable
%macro print 1
; <- keyword.directive
;      ^ function.macro
    mov rdi, %1
    ;        ^ variable.parameter
%endmacro
