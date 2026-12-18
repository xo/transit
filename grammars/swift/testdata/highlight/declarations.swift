import SwiftUI
// <- keyword.import
//     ^ module

/// A point.
// <- comment.documentation

@MainActor
// <- attribute
struct Point: Equatable {
// <- keyword.type
//     ^ type
    var x: Double = 0.5
    // <- keyword
    //  ^ variable
    //     ^ type.builtin
    //              ^ number
    mutating func move(by dx: Double, _ dy: Int) -> Self {
    // <- keyword.modifier
    //       ^ keyword.function
    //            ^ function
    //                 ^ variable.parameter
    //                    ^ variable.parameter
    //                                  ^ variable.parameter
    //                                              ^ type.builtin
        self.x += dx
        // <- variable.builtin
        //   ^ variable.member
        return self
        // <- keyword.return
    }
}

#if DEBUG
// <- keyword.directive
let names = ["a\tb", "x = \(x + 1)", #"raw \n"#, nil]
//           ^ string
//              ^ string.escape
//                        ^ punctuation.special
//                                   ^ string
//                                               ^ constant.builtin
#endif

let sorted = names.sorted { a, b in a > b }.map { $0.count } /* a /* b */ c */
//                 ^ function.method.call
//                             ^ variable.parameter
//                               ^ keyword.operator
//                                                ^ variable.builtin
//                                                           ^ comment
guard let path = \Point.x else { throw MyError.bad }
// <- keyword.conditional
//               ^ operator
//                ^ type
//                               ^ keyword.exception
