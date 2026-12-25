package app.model;
// <- keyword.import
//      ^ module
//          ^ module
import haxe.ds.StringMap;
//     ^ module
//          ^ module
//             ^ type
/** A shape. */
// <- comment.documentation
@:keep abstract Level(Int) from Int to Int {}
// <- attribute
//     ^ keyword.modifier
//              ^ type.definition
//                    ^ type.builtin
//                         ^ keyword
//                                  ^ keyword
//                                         ^ punctuation.bracket
enum Color { Red; Rgb(r:Int, ?g:Int); }
// <- keyword.type
//   ^ type.definition
//           ^ type
//                ^ constructor
//                    ^ variable.parameter
//                            ^ variable.parameter
typedef User = { name:String, ?age:Int }
// <- keyword.type
//      ^ type.definition
//               ^ property
//                   ^ punctuation.delimiter
//                             ^ property
class Main extends Base {
// <- keyword.type
//    ^ type.definition
//         ^ keyword.type
//                 ^ type
	static inline final MAX = 1_000;
//^ keyword.modifier
//                   ^ constant
//                       ^ operator
//                         ^ number
//                              ^ punctuation.delimiter
	public function new(x:Int) { super(x); }
//      ^ keyword.function
//               ^ constructor
//                            ^ variable.builtin
	function run<T>(a:T):Bool {
//        ^ function
//               ^ variable.parameter
//                    ^ type.builtin
		trace('Hi $name, ${a.b + 1} \n');
//^ function.builtin
//       ^ string
//           ^ variable
//                 ^ punctuation.special
//                     ^ property
//                            ^ string.escape
		if (~/^a+$/i.match(s)) return true; // done
//^ keyword.conditional
//    ^ string.regexp
//             ^ function.method.call
//                       ^ keyword.return
//                              ^ boolean
//                                    ^ comment
		for (i in 0...10) throw new Error(null);
//^ keyword.repeat
//       ^ keyword.repeat
//           ^ operator
//                  ^ keyword.exception
//                        ^ keyword.operator
//                            ^ constructor
//                                  ^ constant.builtin
		#if js foo(Math.PI, a.Foo); #end
//^ keyword.directive
//       ^ function.call
//                ^ constant
//                      ^ type
//                            ^ keyword.directive
		macro $v{x};
//^ keyword.modifier
//      ^ variable.special
	}
}
import haxe.macro.Expr.*;
//          ^ keyword.modifier
//                     ^ operator
