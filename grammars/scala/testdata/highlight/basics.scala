package com.example
// <- keyword.import
//      ^ module
import scala.util.{Try, Success}
// <- keyword.import
//           ^ variable.member
//                 ^ type

/* a /* nested */ comment */
//                ^ comment
@main def run(args: Array[String], n: Int = 3): Unit =
// <- attribute
//    ^ keyword.function
//        ^ function
//            ^ variable.parameter
//                  ^ type
//                        ^ type
//                                 ^ variable.parameter
//                                        ^ operator
//                                          ^ number
//                                              ^ type
    val xs = List(1, 2, 3).map(_ * 2)
//  ^ keyword
//      ^ variable
//           ^ function.call
//                         ^ function.method.call
//                               ^ operator
    println(s"Hi $name, ${xs.length} items\n")
//  ^ function.call
//          ^ function.call
//            ^ string
//               ^ punctuation.special
//                ^ variable
//                           ^ variable.member
//                                        ^ string.escape
    val c = 'a' :: 'sym :: Nil
//          ^ character
//              ^ operator
//                 ^ string.special.symbol
    if xs.isEmpty then return else throw new Error("x")
//  ^ keyword.conditional
//                ^ keyword.conditional
//                     ^ keyword.return
//                                 ^ keyword.exception
//                                       ^ keyword.operator
//                                                 ^ string
    for x <- xs do println(x) // done
//  ^ keyword.repeat
//        ^ operator
//              ^ keyword.repeat
//                            ^ comment

sealed trait Shape[A] extends Any:
// <- keyword.modifier
//     ^ keyword.type
//           ^ type
//                 ^ type
//                    ^ keyword
    extension (a: A) def area(using ctx: Ctx): Double = 0.5e1
//  ^ keyword
//             ^ variable.parameter
//                       ^ function
//                            ^ keyword
//                                                      ^ number
case class Point(x: Double, y: Double) { override def toString = this.x.toString }
// <- keyword.conditional
//         ^ type
//               ^ variable.parameter
//                                       ^ keyword.modifier
//                                                               ^ variable.builtin
val ok = true && x != null
//       ^ boolean
//                    ^ constant.builtin
