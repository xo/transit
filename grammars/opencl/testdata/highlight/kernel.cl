#include <utils.h>
// <- keyword.import
//       ^ string
#include "common.clh"
//       ^ string
#pragma OPENCL EXTENSION cl_khr_fp64 : enable
// <- keyword.directive
//                       ^ constant.builtin
//                                   ^ punctuation.delimiter
#define GROUP 64
// <- keyword.directive
//      ^ constant
//            ^ number
#define SQ(x) ((x) * (x))
//      ^ function.macro
#error not ready
//     ^ string

/* The constants. */
// <- comment
__constant sampler_t smp = CLK_FILTER_NEAREST;
// <- keyword.storage
//         ^ type.builtin
//                   ^ variable
//                       ^ operator
//                         ^ constant.builtin

typedef struct __attribute__((packed)) {
// <- keyword.type
//             ^ attribute
//                            ^ attribute
    float4 pos;
    // <- type.builtin
    //     ^ variable
    uchar id;
    // <- type.builtin
} Particle;
//^ type
struct Node { int n; };
//     ^ type

float4 *slot() { }
//      ^ function
float4 scale(float4 v, float k) { return v * k; }
// <- type.builtin
//     ^ function
//                  ^ variable.parameter
//                           ^ variable.parameter
//                                ^ keyword.return

__kernel __attribute__((reqd_work_group_size(8, 8, 1)))
// <- keyword.storage
//       ^ attribute
//                      ^ attribute
void step1(__global Particle *restrict ps, read_only image2d_t img) {
// <- type.builtin
//   ^ function
//         ^ keyword.storage
//                  ^ type
//                            ^ keyword.modifier
//                                     ^ variable.parameter
//                                         ^ keyword.storage
//                                                   ^ type.builtin
//                                                             ^ variable.parameter
    size_t i = get_global_id(0);
    // <- type.builtin
    //         ^ function.builtin
    ps[i].pos.xyz += (float3)(1.0f, 0x1p3f, M_PI_F);
    //^ punctuation.bracket
    //    ^ property
    //        ^ property
    //            ^ operator
    //                ^ type.builtin
    //                        ^ number
    //                                      ^ constant.builtin
    barrier(CLK_LOCAL_MEM_FENCE);
    // <- function.builtin
    int4 k = convert_int4_sat(ps->pos) + clamp(a, 0, GROUP);
    //       ^ function.builtin
    //                          ^ operator
    //                                   ^ function.builtin
    //                                               ^ constant
    for (int j = 0; j < vec_step(k); j++) continue;
    // <- keyword.repeat
    //                  ^ keyword.operator
    if (true) goto done; else helper(x);
    // <- keyword.conditional
    //  ^ boolean
    //             ^ label
    //                        ^ function.call
    printf("%v4f\n", 'c');
    //     ^ string
    //          ^ string.escape
    //               ^ character
}

template <typename T>
// <- keyword
//        ^ keyword.type
//                 ^ type
class Pool {
    T get() { return this->a.b(); }
    //^ function
    //               ^ variable.builtin
    //                       ^ function.method.call
};
namespace util { }
//        ^ module
[[clang::unroll]] [[nodiscard]] int make() { return util::f(float4(1)); }
// <- punctuation.special
//       ^ attribute
//                  ^ attribute
//                                  ^ function
//                                                  ^ module
//                                                          ^ constructor
