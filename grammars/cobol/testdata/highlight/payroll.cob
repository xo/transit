*> A comment at the start of a line holds the line break before it, so each
*> line of this file starts with 8 spaces.
        >>SOURCE FORMAT FREE
        *> <- keyword.directive
        IDENTIFICATION DIVISION.
        *> <- keyword
        *>             ^ keyword.type
        *>                     ^ punctuation.delimiter
        PROGRAM-ID. PAYROLL.
        *> <- keyword.type
        *>          ^ module
        AUTHOR. Grace O'Hara.
        *> <- keyword
        *>      ^ string.documentation
        data division.
        file section.
        FD PAY-FILE.
        *> <- keyword
        *> ^ type.definition
        working-storage section.
        copy custrec.
        *> <- keyword.import
        *>   ^ module
        01 ws-total PIC S9(5)V99 COMP-3 VALUE ZERO.
        *> <- number
        *> ^ variable
        *>          ^ keyword
        *>              ^ string.special
        *>                       ^ type.builtin
        *>                              ^ keyword
        *>                                    ^ constant.builtin
        PROCEDURE DIVISION.
        MAIN-LOGIC SECTION.
        *> <- function
        *>         ^ keyword.type
        1000-START.
        *> <- function
            PERFORM 2000-READ THRU 2000-EXIT UNTIL WS-EOF = "Y"
            *> <- keyword.repeat
            *>      ^ function.call
            *>                ^ keyword
            *>                               ^ keyword.repeat
            *>                                              ^ string
            PERFORM WS-COUNT TIMES
            *>      ^ variable
            *>               ^ keyword.repeat
                CALL "SUB" USING WS-A (1:3)
                *> <- keyword.function
                *>                    ^ punctuation.bracket
            END-PERFORM
            IF WS-A > 1.5 AND NOT WS-B
            *> <- keyword.conditional
            *>      ^ operator
            *>        ^ number
            *>            ^ keyword.operator
                SET WS-OK TO TRUE
                *>           ^ boolean
            END-IF
            MOVE FUNCTION UPPER-CASE (WS-A) TO WS-B
            *>   ^ keyword.function
            *>            ^ function.builtin
            EXEC SQL SELECT NAME INTO :WS-NAME FROM CUST END-EXEC.
            *> <- keyword.directive
            *>                                           ^ keyword.directive
            GO TO 9999-EXIT.
            *>    ^ function.call
            TRY RAISE X CATCH E END-TRY
            *> <- keyword.exception
            STOP RUN.
            *> <- keyword.return
        END PROGRAM PAYROLL.
        *>          ^ module
