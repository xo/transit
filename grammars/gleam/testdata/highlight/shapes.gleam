//// Shapes and their areas.
// <- comment.documentation

import gleam/io
// <- keyword.import
//     ^ module
//          ^ operator
import gleam/option.{type Option, Some}
//                   ^ keyword.type
//                        ^ type

/// A shape.
// <- comment.documentation
pub type Shape {
// <- keyword.modifier
//  ^ keyword.type
//       ^ type
  Circle(radius: Float)
  // <- constructor
  //     ^ variable
  //             ^ type
}

@external(erlang, "math", "pi")
// <- attribute
//                ^ string
pub fn pi() -> Float

pub fn area(shape: Shape, _scale: Int) -> Float {
//  ^ keyword.function
//     ^ function
//          ^ variable.parameter
//                 ^ type
//                        ^ comment.unused
  case shape {
  // <- keyword.conditional
    Circle(r) -> r *. r *. pi()
    //        ^ operator
    //                     ^ function.call
  }
}

pub fn main() {
  let pair = #(1.5, "a\n")
  // <- keyword.storage
  //         ^ punctuation.bracket
  //           ^ number.float
  //                  ^ string.escape
  let ok = True
  //       ^ boolean
  pair.0 |> io.debug
  //  ^ punctuation.delimiter
  //     ^ operator
  //           ^ variable.member
  echo Nil
  // <- keyword.debug
  //   ^ constant.builtin
  todo
  // <- keyword.exception
}
