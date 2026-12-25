%cube(1);
// <- keyword.modifier
include <lib/a.scad>
// <- keyword.import
//      ^ string.special.path
/* A part. */
// <- comment
$fn = 0x20;
// <- variable.builtin
//  ^ operator
//    ^ number
module box(size, r = 2) {
// <- keyword.function
//     ^ function
//         ^ variable.parameter
//             ^ punctuation.delimiter
//               ^ variable.parameter
    translate([0, 0, r]) cube(size, center = true);
    // <- function.builtin
    //        ^ punctuation.bracket
    //               ^ variable
    //                              ^ variable.parameter
    //                                       ^ boolean
    #lid(a * 2); %pin();
    // <- keyword.modifier
    //     ^ operator
    //           ^ keyword.modifier
    //            ^ function.call
}
*box([1, 2]);
// <- keyword.modifier
function area(v) = v.x * PI;
// <- keyword.function
//       ^ function
//            ^ variable.parameter
//                   ^ property
//                     ^ operator
//                       ^ constant.builtin
g = function (x) x * 2;
//  ^ keyword.function
//            ^ variable.parameter
for (i = [0:9]) if (i == 3) echo("a\n"); else union() { !sphere(1); }
// <- keyword.repeat
//   ^ variable
//         ^ punctuation.delimiter
//              ^ keyword.conditional
//                          ^ function.builtin
//                               ^ string
//                                 ^ string.escape
//                                                      ^ keyword.modifier
w = let (a = 1) a;
//  ^ keyword
