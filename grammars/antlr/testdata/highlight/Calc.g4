/** The rules of a calculator. */
// <- comment.documentation
grammar Calc;
// <- keyword
//      ^ type
//          ^ punctuation.delimiter
options { language = Java; k = 2; a = true; }
// <- keyword
//      ^ punctuation.bracket
//        ^ property
//                 ^ operator
//                   ^ constant
//                             ^ number
//                                    ^ boolean
import Base;
// <- keyword.import
//     ^ module
@parser::members { int n; }
// <- punctuation.special
// ^ keyword
//       ^ attribute
//               ^ punctuation.bracket
@header { return "a"; }
// ^ attribute
expr returns [int v] throws E
// <- function
//   ^ keyword.return
//                   ^ keyword.exception
  : <assoc=right> left=expr '\n' expr # Add
  //^ operator
  // ^ property
  //              ^ variable.parameter
  //                   ^ variable
  //                        ^ string
  //                         ^ string.escape
  //                                  ^ punctuation.special
  //                                    ^ label
  | ID EOF -> ^(ID $left)
  // <- operator
  // ^ constant
  //   ^ constant.builtin
  //          ^ operator
  //               ^ variable
  ;
  catch [E e] { }
  // <- keyword.exception
fragment D : [0-9] ;
// <- keyword.modifier
//       ^ function
//            ^ string.regexp
mode IN;
//   ^ module
WS : ' ' -> type(T), channel(HIDDEN) ;
//          ^ function.builtin
//                   ^ function.builtin
//                           ^ constant
