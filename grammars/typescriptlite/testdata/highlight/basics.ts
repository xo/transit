export interface User<T> extends Base { id: number; name?: string; }
// <- keyword.import
//     ^ keyword
//               ^ type.definition
//                       ^ keyword
//                               ^ type
//                                      ^ property
//                                          ^ type.builtin
//                                                  ^ property
//                                                         ^ type.builtin
type Result = { ok: boolean } | Error;
// <- keyword
//   ^ type.definition
//              ^ property
//                  ^ type.builtin
//                            ^ operator
//                              ^ type
function greet(name: string, age?: number): Promise<void> { return /hi/.test(name) ? 1 / 2 : 0; }
// <- keyword.function
//       ^ function
//             ^ variable.parameter
//                           ^ variable.parameter
//                   ^ type.builtin
//                                          ^ type
//                                                  ^ keyword.operator
//                                                          ^ keyword.return
//                                                                 ^ string.regexp
//                                                                      ^ function.method.call
//                                                                                     ^ operator
enum Color { Red = 1, Green }
// <- keyword
//   ^ type.definition
//           ^ constant
//                 ^ number
const el = <div className={cls}>Hi</div> as unknown as HTMLElement;
// <- keyword.storage
//         ^ tag.delimiter
//          ^ tag
//              ^ tag.attribute
//                         ^ variable
//                                       ^ keyword
//                                          ^ type.builtin
//                                                     ^ type
class Shape implements Drawable { private sides: number; area(): number { return 0; } }
// <- keyword
//    ^ type
//          ^ keyword
//                     ^ type
//                                ^ keyword.modifier
//                                        ^ property
//                                                       ^ function.method
import type { A } from "./types"; // done
// <- keyword.import
//     ^ keyword
//                ^ keyword
//                     ^ string
//                                ^ comment
