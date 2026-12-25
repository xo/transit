REPORT zdemo.
" <- keyword
"      ^ module
"! The circles.
" <- comment.documentation
INCLUDE zdemo_top.
" <- keyword.import
"       ^ module
CLASS zcl_circle DEFINITION PUBLIC INHERITING FROM zcl_shape.
" <- keyword.type
"     ^ type
"                ^ keyword
"                           ^ keyword.modifier
"                                                  ^ type
  PUBLIC SECTION.
    TYPES ty_radii TYPE STANDARD TABLE OF f WITH EMPTY KEY.
    " <- keyword.type
    "     ^ type.definition
    "              ^ keyword.type
    "                                     ^ type
    DATA mo_ref TYPE REF TO zcl_circle READ-ONLY.
    " <- keyword.modifier
    "    ^ variable
    "                       ^ type
    "                                  ^ keyword.modifier
    METHODS total IMPORTING !iv_a TYPE i RAISING cx_root.
    " <- keyword.function
    "       ^ function
    "                       ^ operator
    "                                  ^ type.builtin
    "                                    ^ keyword.exception
    "                                            ^ type
    CLASS-METHODS: make.
    " <- keyword.function
    "              ^ function
ENDCLASS.

METHOD total.
" <- keyword.function
"      ^ function
  LOOP AT it_a ASSIGNING FIELD-SYMBOL(<a>) WHERE x > 0.
  " <- keyword.repeat
  "       ^ variable
  "                                   ^ variable.special
  "                                              ^ variable
  "                                                ^ operator
    <a>-name = |a { lv_x WIDTH = 10 } \n|.
    "  ^ punctuation.delimiter
    "   ^ property
    "        ^ operator
    "          ^ string
    "             ^ punctuation.special
    "               ^ variable
    "                    ^ keyword
    "                                 ^ string.escape
  ENDLOOP.
  IF sy-subrc = 0 AND lv_ok = abap_true OR x IS INITIAL.
  " <- keyword.conditional
  "  ^ variable.builtin
  "           ^ operator
  "             ^ number
  "               ^ keyword.operator
  "                           ^ boolean
  "                                             ^ constant.builtin
    lo_a = NEW zcl_a( iv_a = 1 data = VALUE #( ) ).
    "      ^ keyword.operator
    "          ^ type
    "                 ^ variable.parameter
    "                          ^ variable.parameter
    "                                       ^ punctuation.special
    lo_a->run( zcl_b=>gc_x ).
    "   ^ punctuation.delimiter
    "     ^ function.method.call
    "        ^ punctuation.bracket
    "          ^ type
    "                 ^ constant
    lv_n = lines( lt_a ) + strlen( 'text' ) ##NEEDED.
    "      ^ keyword
    "                      ^ function.call
    "                              ^ string
    "                                       ^ attribute
    PERFORM get_data. ref->* = 1. value = 2.
    "       ^ function.call
    "                      ^ operator
    "                             ^ variable
  ENDIF.
  TRY. RETURN. CATCH cx_root. ENDTRY.
  " <- keyword.exception
  "    ^ keyword.return
  "                  ^ type
ENDMETHOD.
