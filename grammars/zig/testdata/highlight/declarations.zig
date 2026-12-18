//! A module of examples.
// <- comment.documentation

const std = @import("std");
// <- keyword.storage
//    ^ variable
//          ^ function.builtin
//                  ^ string

const Point = struct { x: i32, y: f64 = 1.5 };
//    ^ type
//            ^ keyword.type
//                     ^ variable
//                        ^ type.builtin
//                                      ^ number

/// Adds two numbers.
pub fn add(a: u32, b: u7) !u32 {
// <- keyword.modifier
//  ^ keyword.function
//     ^ function
//         ^ variable.parameter
//            ^ type.builtin
//                 ^ variable.parameter
//                        ^ operator
    const s = "a\n";
    //         ^ string
    //          ^ string.escape
    const m =
        \\a line
        // <- string
    ;
    const c = 'a';
    //        ^ character
    const e = error{ OutOfMemory, Bad };
    //        ^ keyword.type
    //               ^ constant
    blk: {
    // <- label
        break :blk 0x1F;
        // <- keyword.repeat
        //    ^ label
        //         ^ number
    }
    outer: while (i < n) : (i += 1) {
    // <- label
    //     ^ keyword.repeat
        continue :outer;
    }
    var p: Point = .{ .x = 1, .y = 2 };
    //     ^ type
    //                 ^ variable.member
    const q = p.get(MAX_LEN) orelse null;
    //          ^ function.method.call
    //              ^ constant
    //                       ^ keyword.conditional
    //                              ^ constant.builtin
    return error.Bad;
    // <- keyword.return
    //           ^ constant
}

test "add" {
// <- keyword
//   ^ string.special
    try std.testing.expect(add(1, 2) == 3);
    // <- keyword.exception
    //                     ^ function.call
}
