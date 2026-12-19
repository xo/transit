/// Shapes and their areas.
// <- comment.documentation
module app.shapes;
// <- keyword.import
//     ^ module

import std.stdio;
// <- keyword.import
//     ^ module
//         ^ variable.member

enum MAX_SHAPES = 16;
// <- keyword.type
//   ^ type

struct Point {
// <- keyword.type
//     ^ type
    double x = 0.5;
    // <- type.builtin
    //     ^ variable
    //         ^ number
}

class Circle : Shape {
//    ^ type
//             ^ type
    private immutable double radius;
    // <- keyword.modifier
    //      ^ keyword.modifier

    this(double r) @safe pure nothrow {
    // <- variable.builtin
    //             ^ attribute
        this.radius = r;
        //   ^ variable.member
    }

    override double area() const {
    //              ^ function
        return PI * radius * radius;
        // <- keyword.return
        //     ^ constant
    }
}

Point origin(int n) { return Point(); }
//    ^ function
//           ^ type.builtin

void main() {
//   ^ function
    auto shapes = [new Circle(1.5)];
    //             ^ keyword.operator
    foreach (s; shapes) {
    // <- keyword.repeat
        writeln("area: ", s.area(), '\n');
        // <- function.call
        //      ^ string
        //                  ^ function.method.call
        //                          ^ character
    }
    string name = to!string(42) ~ "\x41";
    // <- type.builtin
    //              ^ operator
    //                               ^ string.escape
    if (name is null) return;
    // <- keyword.conditional
    //            ^ constant.builtin
}
