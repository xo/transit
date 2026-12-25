#+build linux
// <- keyword.directive
package main
// <- keyword.import
//      ^ module
import rl "vendor:raylib" // the library
// <- keyword.import
//     ^ module
//        ^ string
//                        ^ comment
MAX_SIZE :: 100
// <- constant
//       ^ operator
//          ^ number
Point :: struct { x: f32, next: ^Point }
// <- type.definition
//       ^ keyword.type
//                ^ property
//                   ^ type.builtin
//                        ^ property
//                              ^ operator
//                               ^ type
Packed :: struct #packed { x: int }
//               ^ keyword.directive
//                         ^ property
Stack :: struct($T: typeid) { data: []T }
//              ^ type.parameter
//                  ^ keyword.type
//                            ^ property
@(private="file")
//^ attribute
@test
add :: proc(a: int, b := 2) -> (sum: int) { return a + b }
// <- function
//     ^ keyword.function
//          ^ variable.parameter
//                              ^ variable.parameter
//                                          ^ keyword.return
//                ^ punctuation.delimiter
//                                        ^ punctuation.bracket
fast :: #force_inline proc() {}
// <- function
//      ^ keyword.directive
main :: proc() {
	p := Point{x = 1, next = nil}
//    ^ type
//          ^ property
//            ^ operator
//                 ^ property
//                        ^ constant.builtin
	outer: for i in 0..<10 { if i == 3 do continue outer }
//^ label
//      ^ keyword.repeat
//            ^ keyword.operator
//                ^ operator
//                        ^ keyword.conditional
//                                     ^ keyword.repeat
//                                              ^ label
	rl.InitWindow(f32(1), len(xs), Handle(2), foo(true), "a\n", `b`)
//  ^ function.method.call
//             ^ type.builtin
//                     ^ function.builtin
//                              ^ type
//                                         ^ function.call
//                                             ^ boolean
//                                                      ^ string.escape
//                                                           ^ string
	buf: [4]byte = --- ; c := 'x'
//  ^ punctuation.delimiter
//              ^ constant.builtin
//                         ^ character
	if ok { x = 1 }
//       ^ variable
	p.x = context.user_index or_else 1; _ = p.Kind; _ = p.MAX_SIZE
// ^ variable.member
//     ^ variable.builtin
//                        ^ keyword.operator
//                                   ^ character.special
//                                         ^ type
//                                                     ^ constant
	val := f() or_return
//          ^ keyword.return
//^ variable
}
