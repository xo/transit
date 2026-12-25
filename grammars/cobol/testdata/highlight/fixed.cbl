000100* A comment of the fixed form.
000200 IDENTIFICATION DIVISION.
                   *> ^ keyword.type
000300 PROGRAM-ID. HELLO.
               *>  ^ module
      * Another comment.
       PROCEDURE DIVISION.
       *> ^ keyword
           DISPLAY "HELLO, WOR
      -    "LD".
           *>^ string
       MAIN-PARA.
       *> ^ function
           ADD 1 TO WS-I.
           *>  ^ number
