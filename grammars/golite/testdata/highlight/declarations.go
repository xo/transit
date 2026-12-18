package main

//^ keyword.import
//      ^ module

import str "strings"

//     ^ module
//         ^ string

type Point struct{ X, Y int }

//^ keyword.type
//    ^ type
//          ^ keyword.type
//                      ^ type.builtin

func (p *Point) Move(dx int) error {
	//^ keyword.function
	//   ^ variable.parameter
	//     ^ operator
	//             ^ function.method
	//                  ^ variable.parameter
	//                     ^ type.builtin
	//                          ^ type.builtin
	return nil
	// <- keyword.return
	//     ^ constant.builtin
}

func (c Point) Area() float64 { return 0 }

//      ^ type

func Map[T any](s []T, f func(T) bool) []T {
	//  ^ function
	//      ^ type.parameter
	//             ^ variable.parameter
	//                 ^ type
	out := make([]T, 0, len(s)) // a comment
	//  ^ operator
	//     ^ function.builtin
	//                  ^ function.builtin
	//                          ^ comment
	for _, v := range s {
		//          ^ keyword.repeat
		if f(v) {
			//^ function.call
			out = append(out, v)
		} else {
			//^ keyword.conditional
			continue
			//^ keyword.repeat
		}
	}
	return out
}

func main() {
	go fmt.Println("a\tb", 'x', `raw`, 0x1F, 1.5e3, true)
	// <- keyword.coroutine
	//     ^ function.method.call
	//              ^ string
	//               ^ string.escape
	//                      ^ character
	//                           ^ string
	//                                  ^ number
	//                                              ^ boolean
	var m map[string]Point
	// <- keyword
	//    ^ keyword.type
	//               ^ type
	_ = m[str.ToUpper("k")].X
	//        ^ function.method.call
	//                      ^ variable.member
}
