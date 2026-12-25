#!/usr/bin/env vala
using Gtk;
// <- keyword.import
//    ^ module
//       ^ punctuation.delimiter
/** A doc comment. */
// <- comment.documentation
/* A comment. */
// <- comment
App make (App? x = null) { }
//  ^ function.method
//             ^ variable.parameter
namespace My.App {
// <- keyword.type
//        ^ module
//           ^ module
//               ^ punctuation.bracket
#if DEBUG
// <- keyword.directive
//  ^ constant
#endif
    [GtkTemplate (ui = "a.ui")]
//   ^ attribute
//                     ^ string
    public class Window : Gtk.Window {
//  ^ keyword.modifier
//         ^ keyword.type
//               ^ type
//                        ^ type
//                            ^ type
        public int width { get; construct set; default = 10; }
//             ^ type.builtin
//                 ^ variable
//                         ^ keyword
//                              ^ keyword
//                                                       ^ number
        public signal void moved (int x, string? y, List<int> z);
//             ^ keyword.type
//                    ^ type.builtin
//                         ^ function.method
//                                    ^ variable.parameter
//                                               ^ variable.parameter
//                                                            ^ variable.parameter
        public async Foo load (Foo a, string b = "x") throws Error {
//             ^ keyword.coroutine
//                   ^ type
//                       ^ function.method
//                                 ^ variable.parameter
//                                           ^ variable.parameter
//                                                    ^ keyword.exception
            var b = new Button.with_label ("a\n");
//          ^ type.builtin
//              ^ variable
//                  ^ keyword.operator
//                      ^ type
//                             ^ function.method.call
//                                         ^ string
//                                           ^ string.escape
            this.title = @"$name: $(count + 1)";
//          ^ variable.builtin
//               ^ property
//                       ^ string
//                         ^ variable
//                                ^ punctuation.special
//                                  ^ variable
//                                        ^ operator
//                                          ^ number
            if (/^a+$/i.match (s)) return null;
//          ^ keyword.conditional
//              ^ string.regexp
//                      ^ function.method.call
//                                 ^ keyword.return
//                                        ^ constant.builtin
            foreach (var x in xs) { print ("%s", x); }
//          ^ keyword.repeat
//                         ^ keyword.operator
//                                  ^ function.call
            yield p->run ();
//          ^ keyword.coroutine
//                 ^ operator
//                   ^ function.method.call
            char c = '\n'; bool d = true;
//          ^ type.builtin
//                   ^ character
//                                  ^ boolean
            Object (x: Mode.READ);
//          ^ constructor
//                     ^ type
//                          ^ constant
        }
    }
}
