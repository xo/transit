\ A comment.
\ <- comment
\G Documentation.
\ <- comment.documentation
include lib/ext.fs
\ <- keyword.import
\       ^ string.special.path
: Square ( n -- n*n ) dup * ;
\ <- keyword.function
\ ^ function
\        ^ comment
\                     ^ function.builtin
\                         ^ operator
\                           ^ keyword.function
VARIABLE total
\ <- keyword.type
\        ^ variable
10 Constant ten
\ <- number
\  ^ keyword.type
\           ^ constant
synonym foo bar
\ <- keyword.function
\       ^ function
\           ^ function.call
: test {: a b -- c :} a IF b ELSE 2.5e THEN
\      ^ variable.parameter
\                     ^ variable
\                       ^ keyword.conditional
\                                 ^ number.float
  10 0 ?do i . loop exit
  \    ^ keyword.repeat
  \        ^ keyword.repeat
  \          ^ function.builtin
  \                 ^ keyword.return
  ." Hello" [char] x 'a' true ['] dup catch
  \ <- function.builtin
  \  ^ string
  \         ^ keyword
  \                ^ character
  \                  ^ character
  \                      ^ boolean
  \                           ^ keyword
  \                               ^ function.call
  \                                   ^ keyword.exception
  5 to total ; immediate
  \ ^ keyword
  \    ^ variable
  \            ^ keyword
[IF] foo [THEN]
\ <- keyword.directive
\    ^ variable
