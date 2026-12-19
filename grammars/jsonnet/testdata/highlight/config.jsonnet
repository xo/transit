// A config of a service.
// <- comment
local lib = import 'lib.libsonnet';
// <- keyword.storage
//    ^ variable
//          ^ keyword.import
//                 ^ string
local add(a, b=1) = a + b;
//    ^ function
//        ^ variable.parameter
//                    ^ operator
{
  name: 'web',
  // <- property
  //  ^ punctuation.delimiter
  hidden:: true,
  // <- property
  //       ^ boolean
  size(n):: n * 2,
  // <- function.method
  //   ^ variable.parameter
  ports: [p for p in std.range(1, 3)],
  //        ^ keyword.repeat
  //                 ^ module.builtin
  //                     ^ function.method.call
  root: $.name + self.size(1),
  //    ^ variable.builtin
  //                  ^ function.method.call
  check: if x == null then error 'no' else 0,
  //     ^ keyword.conditional
  //                ^ constant.builtin
  //                         ^ keyword.exception
  text: |||
    a text block
  |||,
  f: function(x) x.y,
  // ^ keyword.function
  //          ^ variable.parameter
  //               ^ variable.member
}
