#NoEnv
; <- keyword.directive
^!n::
; <- string.special.key
MsgBox, Hello %name%`, it isn't 5
; <- function.builtin
;     ^ punctuation.delimiter
;       ^ string
;             ^ variable.special
;                   ^ string.escape
Sleep, 1000
;      ^ number
MsgBox, % "a" . b
;       ^ punctuation.special
;         ^ string
;             ^ operator
;               ^ variable
if ErrorLevel
; <- keyword.conditional
;  ^ variable.builtin
    Send {Enter}
    ; <- function.builtin
    ;    ^ punctuation.bracket
else Run notepad.exe
;    ^ function.builtin
return
; <- keyword.return

Start:
; <- label
;    ^ punctuation.delimiter
name = John ; a comment
; <- variable
;    ^ operator
;      ^ string
;           ^ comment
goto Start
;    ^ label
text =
(
It's a section
; <- string
)
Swap(ByRef a, ByRef b)
; <- function
;    ^ keyword.modifier
;          ^ variable.parameter
{
}
obj := new Foo()
;      ^ keyword.operator
;          ^ type
