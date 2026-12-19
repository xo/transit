/** The service of the tutorial. */
// <- comment.documentation
include "shared.thrift"
// <- keyword.import
//      ^ string
namespace go tutorial.api
// <- keyword
//           ^ module
namespace * tutorial
//          ^ module

typedef i32 MyInteger
// <- keyword.type
//      ^ type.builtin
//          ^ type.definition

const i32 MAX_COUNT = 10 # a comment
// <- keyword
//        ^ constant
//                  ^ operator
//                    ^ number
//                       ^ comment

enum Operation {
//   ^ type
  ADD = 1,
  // <- constant
  Divide = 4
  // <- constant
}

struct Work {
// <- keyword.type
//     ^ type
  1: i32 num1 = 0,
  // <- number
  //     ^ property
  2: required Operation op,
  // ^ keyword.modifier
  //          ^ type
  //                    ^ property
  3: optional map<string, bool> flags;
  //          ^ type.builtin
  //              ^ type.builtin
  //                            ^ property
  4: string comment = "a\n" (go.tag = "json")
  //                  ^ string
  //                    ^ string.escape
  //                         ^ attribute
  5: i32 a 6: i32 b
  //     ^ property
}

service Calculator extends shared.SharedService {
//      ^ type
//                 ^ keyword
//                         ^ type
  void ping(),
  // <- type.builtin
  //   ^ function
  Work calculate(1: i32 logid, 2: Work w) throws (1: InvalidOperation ouch),
  // <- type
  //   ^ function
  //                    ^ variable.parameter
  //                              ^ type
  //                                   ^ variable.parameter
  //                                      ^ keyword.exception
  //                                                 ^ type
  //                                                                  ^ variable.parameter
  oneway void zip(1: bool force = true)
  // <- keyword.modifier
  //                              ^ boolean
}
