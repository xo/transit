#Requires AutoHotkey v2.0
; <- keyword.directive
;         ^ string
::btw::by the way
; <- string.special
;      ^ string
#HotIf WinActive("A")
; <- keyword.directive
;      ^ function.builtin
^c::MsgBox 'It`'s'
; <- string.special.key
;   ^ function.builtin
;          ^ string
;             ^ string.escape
class Point extends Base {
; <- keyword.type
;     ^ type
;           ^ keyword.type
;                   ^ type
;                        ^ punctuation.bracket
    static Zero() => Point(0, 0)
    ; <- keyword.modifier
    ;      ^ function
    ;             ^ operator
    ;                ^ function.call
    static One() {
    ;      ^ function
    }
    __New(x, y) {
    ; <- function
    ;     ^ variable.parameter
    ;        ^ variable.parameter
        this.x := x
        ; <- variable.builtin
        ;    ^ property
        this.Move(1)
        ;    ^ function.method.call
    }
    Size {
        get => this.s
        ; <- keyword.function
        set {
        ; <- keyword.function
        }
    }
}
Sum(a, b) => a + b
; <- function
;   ^ variable.parameter
for i, v in [1, 2] {
; <- keyword.repeat
;        ^ keyword.operator
    try x := A_Index
    ; <- keyword.exception
    ;        ^ variable.builtin
}
y := true, z := unset
;    ^ boolean
;               ^ constant.builtin
o := {a: 1, b: 2}
;     ^ property
;           ^ property
p := {
    key: 1
    ; <- property
}
