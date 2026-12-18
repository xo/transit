module Demo.Shapes
// <- keyword.module
//     ^ module
//          ^ module
open System.IO
// <- keyword.import
//   ^ module
[<Measure>] type m
// <- punctuation.bracket
//^ attribute
//          ^ keyword.type
//               ^ type
type Shape<'T> =
// <- keyword.type
//   ^ type
//         ^ type.parameter
    | Circle of radius: float
//  ^ operator
//    ^ constructor
//           ^ keyword.type
//                      ^ type.builtin
type Point = { X: float; Y: Name }
//             ^ variable.member
//                       ^ variable.member
//                          ^ type
/// Computes n!
// <- comment.documentation
let rec fact (n: int64) : int64 =
// <- keyword
//  ^ keyword
//      ^ function
//            ^ variable
//               ^ type.builtin
    if n <= 1L then 1L else n * fact (n - 1L)
//  ^ keyword.conditional
//       ^ operator
//          ^ number
let area shape =
//  ^ function
//       ^ variable
    match shape with
//  ^ keyword.conditional
    | Some r -> Math.PI * r ** 2.0 (* block *)
//    ^ constructor
//           ^ operator
//                   ^ variable.member
//                                 ^ comment
let g = 9.8<m/s^2>
//  ^ variable
//      ^ number
//         ^ type
let xs = [ 1; 2 ] |> List.map (fun x -> x * 2)
//          ^ punctuation.delimiter
//                ^ operator
//                        ^ variable.member
//                             ^ keyword.function
//                                 ^ variable.parameter
let s = $"Hi {name:N2} {{x}}" + @"C:\t" + 'c'
//      ^ string
//           ^ punctuation.special
//            ^ variable
//                              ^ string
//                                        ^ character
let work = async {
//         ^ function.builtin
    let! data = File.ReadAllTextAsync("a.txt")
//  ^ keyword.coroutine
//                   ^ function.method.call
//                                    ^ string
    return! printfn "%d" data
//  ^ keyword.return
//          ^ function.builtin
}
member this.Area = true
// <- keyword
//          ^ function.method
//                 ^ boolean
#if DEBUG
// <- keyword.directive
