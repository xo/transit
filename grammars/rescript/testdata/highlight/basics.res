@@warning("-27")
// <- attribute
open Belt
// <- keyword.import
//   ^ module
module type S = { type t }
// <- keyword.type
//          ^ module
//                     ^ type.definition
module User = Foo.Bar
//     ^ module
//            ^ module
//                ^ constructor
/** A tree. */
// <- comment.documentation
type rec tree<'a> = Leaf | Node(array<tree<'a>>)
// <- keyword.type
//   ^ keyword.modifier
//       ^ type.definition
//            ^ type.parameter
//                  ^ constructor
//                       ^ operator
//                         ^ constructor
//                              ^ type.builtin
type user = {name: string, age?: int, mutable ok: bool, kind: [#red]}
//           ^ property
//               ^ punctuation.delimiter
//                 ^ type.builtin
//                         ^ property
//                                    ^ keyword.modifier
//                                            ^ property
//                                                             ^ string.special.symbol
external parse: string => 'a = "JSON.parse"
//       ^ function
//                             ^ string
let add = (a: point, ~b, _) => a.x + 1.5 // sum
// <- keyword
//  ^ function
//         ^ variable.parameter
//            ^ type
//                   ^ variable.parameter
//                       ^ character.special
//                               ^ property
//                                   ^ number
//                                       ^ comment
let double = x => ref(x)
//  ^ function
//           ^ variable.parameter
//                ^ function.builtin
let load = async () => await fetch(`a ${b}\n`)
//  ^ function
//         ^ keyword.coroutine
//                     ^ keyword.coroutine
//                           ^ function.call
//                                 ^ string
//                                    ^ punctuation.special
//                                      ^ variable
//                                        ^ string.escape
let rec loop = n => n
//      ^ function
let y = xs->Array.map(f)->Option.getUnsafe->log
//          ^ module
//                ^ function.call
//                               ^ function.call
//                                          ^ function.call
switch c { | 'a' => true | _ if /^a/g => raise(e) }
// <- keyword.conditional
//           ^ character
//                  ^ boolean
//                           ^ keyword.conditional
//                              ^ string.regexp
//                                       ^ function.builtin
//       ^ punctuation.bracket
try f() catch { | _ => () }
// <- keyword.exception
//      ^ keyword.exception
for i in 0 to 3 { () }
// <- keyword.repeat
//         ^ keyword.repeat
let el = <Foo.Bar id="x" on=cb> {a} </Foo.Bar>
//       ^ tag.delimiter
//        ^ tag
//                ^ tag.attribute
//                   ^ string
//                            ^ tag.delimiter
//                              ^ punctuation.bracket
//                                  ^ tag.delimiter
let js = %raw(`const n = 1; `)
//       ^ function.macro
//             ^ string
let q = %graphql(`query { user }`)
//      ^ function.macro
//                ^ string
