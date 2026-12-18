import { readFile as rf } from "fs";
// <- keyword.import
//       ^ variable
//                ^ keyword
//                        ^ keyword
//                             ^ string
const re = /ab+c/gi, half = total / 2;
// <- keyword.storage
//    ^ variable
//         ^ string.regexp
//                          ^ variable
//                                ^ operator
//                                  ^ number
async function load(url) { return await fetch(url).then(r => r.json()); }
// <- keyword
//    ^ keyword.function
//             ^ function
//                         ^ keyword.return
//                                ^ keyword.coroutine
//                                      ^ function.call
//                                                 ^ function.method.call
//                                                        ^ operator
//                                                             ^ function.method.call
class Point extends Base { static origin() { return new Point(this.x, undefined); } }
// <- keyword
//    ^ type
//          ^ keyword
//                  ^ type
//                         ^ keyword.modifier
//                                ^ function.method
//                                                  ^ keyword.operator
//                                                      ^ constructor
//                                                            ^ variable.builtin
//                                                                 ^ property
//                                                                    ^ constant.builtin
const msg = `Hi ${user.name}!`, MAX_SIZE = 10, o = {key: null, ok: true};
//          ^ string
//              ^ punctuation.special
//                ^ variable
//                     ^ property
//                              ^ constant
//                                         ^ number
//                                                  ^ property
//                                                       ^ constant.builtin
//                                                                 ^ boolean
const el = <div className="a">{text}</div>; // done
//         ^ tag.delimiter
//          ^ tag
//              ^ tag.attribute
//                        ^ string
//                             ^ variable
//                                  ^ tag.delimiter
//                                          ^ comment
for (const x of list) if (x < 2) break;
// <- keyword.repeat
//           ^ keyword
//                    ^ keyword.conditional
//                          ^ operator
//                               ^ keyword.repeat
