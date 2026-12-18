#include <stdio.h>
// <- keyword.import
//       ^ string
#include "point.h"
//        ^ string

#define MAX_LEN 64
// <- keyword.directive
//      ^ constant
#define SQUARE(x) ((x) * (x))
//      ^ function.special

static const unsigned long limit = 0x1FUL;
// <- keyword.modifier
//           ^ type.builtin
//                         ^ variable
//                               ^ operator
//                                 ^ number

struct point {
// <- keyword.type
//     ^ type
	int x, y;
};

size_t count(const struct point *p, size_t n) {
// <- type
//     ^ function
	for (size_t i = 0; i < n; i++) {
	// <- keyword.repeat
		if (p[i].x == 0 && p->y != 0) {
		// <- keyword.conditional
		//       ^ property
		//                  ^ operator
		//                    ^ property
			printf("%s\n", "skip");
			// <- function.call
			//        ^ string.escape
			continue;
		}
	}
	char c = '\n'; // a comment
	//       ^ character
	//             ^ comment
	if (p == NULL || c == true) goto done;
	//       ^ constant.builtin
	//                    ^ boolean
	//                          ^ keyword.repeat
	//                               ^ label
	return sizeof(struct point);
	// <- keyword.return
	//     ^ keyword.operator
}
