package kube
// <- keyword.import
//      ^ module
import y "encoding/yaml"
// <- keyword.import
//     ^ module
//       ^ string.special.path
#Service: {
// <- type.definition
//      ^ punctuation.delimiter
//        ^ punctuation.bracket
	name:  string
	// <- property
	//     ^ type.builtin
	port?: int & >0
	// <- property
	//  ^ punctuation.delimiter
	//         ^ operator
	//            ^ number
	"my-key"!: X
	// <- property
	//         ^ variable
	if: null
	// <- property
	//  ^ constant.builtin
	any: _ | _|_
	//   ^ constant.builtin
	//       ^ constant.builtin
}
svc: #Service & kube.#Port
//   ^ type
//              ^ variable
//                   ^ type
let xs = [for i, x in list if x > 1 {x}]
// <- keyword.storage
//     ^ operator
//        ^ keyword.repeat
//                 ^ keyword.repeat
//                         ^ keyword.conditional
on: true @go(On,type=bool)
//  ^ boolean
//       ^ attribute
//          ^ attribute
//           ^ string.special
title: "a \(len(xs)) \n"
//     ^ string
//        ^ punctuation.special
//          ^ function.builtin
//             ^ punctuation.bracket
//                 ^ punctuation.special
//                   ^ string.escape
raw: #"b \#(xs.y)"#
//       ^ punctuation.special
//             ^ variable.member
z: strings.MinRunes(3)
//         ^ function.method.call
w: pick(1)
// ^ function.call
import (
	"list"
	// <- string.special.path
)
// <- punctuation.bracket
