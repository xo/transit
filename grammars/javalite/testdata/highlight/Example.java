package com.example;
// <- keyword.import
//      ^ module
//          ^ module

import java.util.List;
//     ^ module
//          ^ module
//               ^ type

/** A point. */
// <- comment.documentation
@Deprecated(since = "9")
// <- attribute
public final class Point extends Shape implements Comparable<Point> {
// <- keyword.modifier
//           ^ keyword.type
//                 ^ type
//                       ^ keyword.type
//                               ^ type
	private static final int MAX_SIZE = 0x1F;
	//                       ^ constant
	//                                  ^ number

	@Override
	// <- attribute
	public int compareTo(Point other) {
	//         ^ function.method
	//                   ^ type
	//                         ^ variable.parameter
		String s = """
		// <- type
		//         ^ string
			text "block" \n
			""";
		char c = '\n';
		//       ^ character
		names.stream().map(String::valueOf).forEach(n -> System.out.println(n));
		//    ^ function.method.call
		//                         ^ function.method
		//                                            ^ operator
		//                                                          ^ function.method.call
		if (this.x == null || flag == true) return super.hashCode();
		// <- keyword.conditional
		//  ^ variable.builtin
		//       ^ property
		//            ^ constant.builtin
		//                            ^ constant.builtin
		//                                  ^ keyword.return
		//                                         ^ function.builtin
		var list = new ArrayList<String>();
		// <- type.builtin
		//         ^ keyword.operator
		//             ^ type
		throw new IllegalStateException("bad\t");
		// <- keyword.exception
		//                                  ^ string.escape
	}
}
