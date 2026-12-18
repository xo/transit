import 'package:flutter/material.dart' as m show Widget;
// <- keyword.import
//     ^ string
//                                     ^ keyword
//                                          ^ keyword.import
//                                               ^ type

/// A point in the plane.
// <- comment.documentation
@immutable
// <- attribute
class Point extends Shape implements Comparable<Point> {
// <- keyword.type
//    ^ type
//          ^ keyword
//                  ^ type
//                                             ^ operator
    final double x, y; // the coordinates
//  ^ keyword.storage
//        ^ type.builtin
//               ^ variable
//                     ^ comment
    const Point(this.x, this.y);
//  ^ keyword.storage
//        ^ constructor
//              ^ variable.builtin
//                           ^ property
    double get length => sqrt(x * x + y * y);
//         ^ keyword
//             ^ function
//                    ^ operator
//                       ^ function.call
    @override
//  ^ attribute
    String toString() => 'Point($x, ${y.toStringAsFixed(2)})\n';
//         ^ function
//                        ^ string
//                              ^ punctuation.special
//                               ^ variable
//                                  ^ punctuation.special
//                                      ^ function.method.call
//                                                          ^ string.escape
}

Future<void> main(List<String> args) async {
// <- type
//     ^ type.builtin
//           ^ function
//                             ^ variable.parameter
//                                   ^ keyword.coroutine
    late final int? n = args.isEmpty ? null : int.parse(args[0]);
//  ^ keyword.modifier
//             ^ type.builtin
//                ^ operator
//                           ^ property
//                                     ^ constant.builtin
//                                                ^ function.method.call
    var list = <int>[1, 0xFF, 1.5e3, ...?other], re = r'\d+$x';
//  ^ keyword.storage
//                      ^ number
//                                   ^ operator
//                                                    ^ string
    list..add(3)..remove(1);
//      ^ punctuation.delimiter
//        ^ function.method.call
    print(user?.name ?? 'none', #sym);
//            ^ punctuation.delimiter
//              ^ property
//                   ^ operator
//                              ^ string.special.symbol
    for (var i in list) { if (i is int && i ~/ 2 == 0) continue; }
//  ^ keyword.repeat
//             ^ keyword.operator
//                        ^ keyword.conditional
//                              ^ keyword.operator
//                                          ^ operator
//                                                     ^ keyword.repeat
    try { await f(); } on Exception catch (e) { rethrow; }
//  ^ keyword.exception
//        ^ keyword.coroutine
//                     ^ keyword.exception
//                                  ^ keyword.exception
//                                              ^ keyword.exception
    return true;
//  ^ keyword.return
//         ^ boolean
}
