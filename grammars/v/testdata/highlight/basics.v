module main
// <- keyword.import
//     ^ module
import net.http as h
//     ^ module
//         ^ module
//              ^ keyword.operator
//                 ^ module
#include <stdio.h>
// <- keyword.directive
const max = 1_000 // limit
// <- keyword.modifier
//    ^ constant
//        ^ operator
//          ^ number
//                ^ comment
@[heap]
// <- punctuation.bracket
//^ attribute
pub struct User { name string }
// <- keyword.modifier
//  ^ keyword.type
//         ^ type.definition
//                ^ variable
//                     ^ type.builtin
fn (mut u User) rename(name string, other User) !bool {
// <- keyword.function
//  ^ keyword.modifier
//      ^ variable.parameter
//        ^ type
//              ^ function.method
//                     ^ variable.parameter
//                                               ^ type.builtin
	u.name = 'Hi ${name:5s} \n'
// ^ variable.member
//         ^ string
//            ^ punctuation.special
//              ^ variable
//                  ^ string.special
//                       ^ string.escape
	x := http.get(r'a\b') or { panic(err) }
//         ^ function.method.call
//             ^ string
//                     ^ keyword.operator
//                          ^ function.builtin
//                                ^ variable.builtin
	return none
//^ keyword.return
//      ^ constant.builtin
}
fn add[T](a T, b T) T { return User{name: 'x', ok: true} }
// ^ function
//     ^ type.parameter
//        ^ variable.parameter
//                                  ^ property
//                                      ^ punctuation.delimiter
//                                                 ^ boolean
fn run(mut a User) { spawn work(`a`, f64(1), Color(2)) }
// ^ function
//         ^ variable.parameter
//                   ^ keyword.coroutine
//                         ^ function.call
//                              ^ character
//                                   ^ type.builtin
//                                           ^ type
fn C.puts(s &char) int
// ^ module
//   ^ function
fn main() {
// ^ function
	outer: for i in 0 .. 3 { if i == 1 { continue outer } }
//^ label
//      ^ keyword.repeat
//            ^ keyword.operator
//                        ^ keyword.conditional
//                                    ^ keyword.repeat
//                                             ^ label
	$if linux { println(@FILE) }
//^ keyword.directive
//           ^ function.builtin
//                   ^ constant.builtin
	c := time.Duration
//         ^ type
}
fn (s Vec) len() int
//  ^ variable.parameter
//         ^ function.method
fn (v Vec) scale(by f64, mut to Vec) Vec
//               ^ variable.parameter
//                           ^ variable.parameter
import os as sys
//           ^ module
