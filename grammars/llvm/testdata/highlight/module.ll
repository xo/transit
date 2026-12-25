; A module.
; <- comment
source_filename = "a.c"
; <- keyword
;               ^ operator
;                 ^ string
%struct.S = type { i32, ptr }
; <- type
;           ^ keyword.type
;                ^ punctuation.bracket
;                  ^ type.builtin
;                     ^ punctuation.delimiter
%pair = type { i32, i32 }
; <- type
@s = private constant [3 x i8] c"a\0A\00", align 1
; <- variable.global
;    ^ keyword.modifier
;            ^ keyword
;                      ^ number
;                        ^ keyword.operator
;                          ^ type.builtin
;                               ^ string
;                                 ^ string.escape
;                                          ^ keyword.modifier
$f = comdat any
; <- constant
declare void @llvm.trap() #1
; <- keyword.function
;            ^ function.builtin
;                         ^ attribute
define i32 @main(i32 noundef %argc, ptr %argv) #0 !dbg !7 {
; <- keyword.function
;          ^ function
;                    ^ attribute
;                            ^ variable.parameter
;                                       ^ variable.parameter
;                                              ^ attribute
;                                                 ^ attribute
;                                                      ^ constant
entry:
; <- label
  %c = icmp eq i32 %argc, 0
  ; <- variable
  ;    ^ keyword
  ;         ^ keyword.operator
  ;                       ^ number
  br i1 %c, label %a, label %b
  ; <- keyword.conditional
  ;     ^ variable
  ;         ^ type.builtin
  ;               ^ label
a:
  %x = phi i32 [ 0, %entry ], [ %y, %a ]
  ;                 ^ label
  ;                             ^ variable
  ;                                 ^ label
  %r = call i32 @f(ptr @s, i1 true, ptr null)
  ;             ^ function.call
  ;                    ^ variable.global
  ;                           ^ boolean
  ;                                     ^ constant.builtin
  call void @llvm.donothing()
  ;         ^ function.builtin
  #dbg_value(i32 %x, !1, !DIExpression(), !2)
  ; <- function.builtin
  invoke void @g() to label %b unwind label %b
  ; <- keyword.exception
  ;                ^ keyword.operator
  %q = getelementptr %struct.S, ptr %p, i64 0
  ;                  ^ type
  ret i32 0
  ; <- keyword.return
}
!llvm.ident = !{!0}
; <- attribute
;             ^ punctuation.special
;               ^ constant
!0 = distinct !DISubprogram(name: "f", flags: DIFlagPrototyped)
; <- constant
;    ^ keyword.modifier
;             ^ type
;                           ^ property
;                                             ^ constant
^0 = module: (path: "a.o")
; <- constant
