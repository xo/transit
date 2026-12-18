#import <Foundation/Foundation.h>
// <- keyword.import
//      ^ string
#define MAX_SIZE 10
// <- keyword.directive
//      ^ constant.macro
//               ^ number

@interface Point : NSObject <NSCopying>
// <- keyword.type
//         ^ type
//                 ^ type
@property (nonatomic, copy, nullable) NSString *name;
// <- keyword
//         ^ keyword.modifier
//                                    ^ type
//                                             ^ operator
//                                              ^ variable
- (instancetype)initWithX:(double)x y:(double)y;
// <- operator
// ^ type.builtin
//              ^ function.method
//                         ^ type.builtin
//                                  ^ function.method
@end
// <- keyword.type

@implementation Point
// <- keyword.type
//              ^ type
- (void)dealloc {
// ^ type.builtin
//      ^ function.method
    self = [super init]; // a comment
//  ^ variable.builtin
//          ^ variable.builtin
//                ^ function.method.call
//                       ^ comment
    NSArray *a = @[@1, @YES, @"s\n"];
//               ^ punctuation.special
//                 ^ keyword.directive
//                  ^ number
//                      ^ constant
//                           ^ string
//                              ^ string.escape
    [self setName:@"p" withY:y];
//        ^ function.method.call
//                     ^ function.method.call
//                           ^ variable
    void (^block)(int) = ^(int n) { NSLog(@"%d", n); };
//        ^ operator
//                                  ^ function.call
    SEL s = @selector(initWithX:y:);
//  ^ type.builtin
//          ^ keyword.operator
//                    ^ function.method.call
    for (id item in a) { if (item == nil) break; }
//  ^ keyword.repeat
//       ^ type.builtin
//               ^ keyword.modifier
//                                   ^ constant.builtin
//                                        ^ keyword.repeat
    @try { @throw e; } @catch (NSException *e) { return 'c'; }
//  ^ keyword.exception
//         ^ keyword.exception
//                     ^ keyword.exception
//                                               ^ keyword.return
//                                                      ^ character
    p->count = NO;
//     ^ property
//             ^ boolean
}
@end
