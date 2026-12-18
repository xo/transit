package com.example
// <- keyword.import
//      ^ module

import kotlin.math.max
// <- keyword.import

/** A point. */
// <- comment.documentation

@JvmInline
// <- attribute
data class Point(val x: Int, var y: Int = 0) : Shape {
// <- keyword.modifier
//   ^ keyword.type
//         ^ type
//               ^ keyword
//                   ^ variable
//                      ^ type.builtin
//                                        ^ number
    override fun area(scale: Double): Double = x * y * scale
    // <- keyword.modifier
    //       ^ keyword.function
    //           ^ function
    //                ^ variable.parameter
    //                       ^ type.builtin
}

fun String.shout(times: Int) = uppercase().repeat(times)
// <- keyword.function
//         ^ function
//               ^ variable.parameter

suspend fun <T> List<T>.firstOr(default: T): T? {
// <- keyword.modifier
//      ^ keyword.function
//           ^ type.parameter
//                      ^ function
    val names = listOf("a\tb", "x = $x, sum = ${x + 1}", 'c', null)
    //          ^ function.call
    //                  ^ string
    //                   ^ string.escape
    //                              ^ variable
    //                                        ^ punctuation.special
    //                                                    ^ character
    //                                                         ^ constant.builtin
    names.forEach { name -> if (it == null) return@forEach }
    //    ^ function.method.call
    //              ^ variable.parameter
    //                      ^ keyword.conditional
    //                          ^ variable.builtin
    //                                      ^ keyword.return
    //                                            ^ label
    outer@ for (i in 0 until 10) { break@outer }
    // <- label
    //     ^ keyword.repeat
    //            ^ keyword.operator
    //                                   ^ label
    return this.firstOrNull() ?: default /* a /* nested */ comment */
    // <- keyword.return
    //     ^ variable.builtin
    //                        ^ operator
    //                                   ^ comment
}
