// A comment.
use os::exec;
// <- keyword.import
//  ^ module
//      ^ module
//          ^ punctuation.delimiter
use sh = crypto::sha256;
//  ^ module
//       ^ module
//               ^ module
use strconv::{itos};
//  ^ module
//           ^ punctuation.bracket
def MAX: size = 0x10;
// <- keyword.modifier
//  ^ constant
//       ^ type.builtin
//              ^ number
type point = struct { x: int, next: nullable *point };
// <- keyword.type
//   ^ type.definition
//           ^ keyword.type
//                    ^ property
//                       ^ type.builtin
//                                  ^ keyword.modifier
//                                            ^ type
type color = enum { RED = 1, BLUE };
//           ^ keyword.type
//                  ^ constant
//                           ^ constant
type err = !(overflow | io::error);
//         ^ operator
//           ^ type
//                    ^ operator
//                      ^ module
//                          ^ type
type s = struct @packed { x: u8 };
//              ^ attribute
//                        ^ property
@test fn run(a: point, b: *io::file, c: []item) (void | err) = {
// <- attribute
//    ^ keyword.function
//       ^ function
//           ^ variable.parameter
//              ^ type
//                     ^ variable.parameter
//                             ^ type
//                                        ^ type
//                                               ^ type.builtin
//                                                      ^ type
	let p = point { x = 1, ... };
	// <- keyword.modifier
	//  ^ variable
	//      ^ type
	//              ^ property
	fmt::printfln("{}: {:x}\n", len(a), `raw`)!;
	// <- module
	//   ^ function.call
	//             ^ string.special
	//                 ^ string.special
	//                     ^ string.escape
	//                          ^ function.builtin
	//                                  ^ string
	match (p.next) {
	// <- keyword.conditional
	//       ^ variable.member
	case let f: file => yield 'a';
	// <- keyword.conditional
	//          ^ type
	//                  ^ keyword.return
	//                        ^ character
	case null => return true;
	//   ^ constant.builtin
	//           ^ keyword.return
	//                  ^ boolean
	};
	for :outer (let i = 0z; i < 3; i += 1) break :outer;
	// <- keyword.repeat
	//   ^ label
	//                  ^ number
	//                                     ^ keyword.repeat
	//                                            ^ label
	let v = :blk { yield x is point; };
	//       ^ label
	//                     ^ keyword.operator
	//                        ^ type
	let (h, _) = p.f(size(int));
	//      ^ character.special
	//             ^ function.method.call
	//               ^ function.builtin
};
fn open(n: size, l: size = 1, m: (size | int), f: fs::flag, p: *item) fs::file = {
//         ^ type.builtin
//                  ^ type.builtin
//                                ^ type.builtin
//                                                    ^ type
//                                                              ^ type
//                                                                        ^ type
	const x = y as fs::mode;
	//             ^ module
	//                 ^ type
	a[0]; b = 1;
	//    ^ variable
};
fn os::exit(status: int) never;
// ^ module
//     ^ function
//                       ^ type.builtin
fn next() item = f;
// ^ function
//        ^ type
