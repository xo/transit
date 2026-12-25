#include <metal_stdlib>
// <- keyword.import
//       ^ string
#define PI 3.14h
// <- keyword.directive
//      ^ constant
//         ^ number
#define SQ(x) ((x) * (x))
//      ^ function.macro
#ifdef FOO
// <- keyword.directive
#error not ready
//     ^ string
#endif
using namespace metal;
// <- keyword.type
//              ^ module

/* The camera. */
// <- comment
struct VertexOut {
// <- keyword.type
//     ^ type
    float4 position [[position]];
    // <- type.builtin
    //              ^ punctuation.special
    //                ^ attribute
    packed_float3 color [[user(locn0)]];
    // <- type.builtin
    //                    ^ attribute
    float area() { return size.x; }
    //    ^ function
};

vertex VertexOut vs_main(const device Vertex *in [[buffer(0)]],
// <- keyword.function
//     ^ type
//               ^ function
//                       ^ keyword.modifier
//                             ^ keyword.storage
//                                            ^ variable.parameter
                         constant Uniforms &u [[buffer(1)]],
                         array<Light, 4> lights, uint id [[vertex_id]]) {
                         //    ^ type
                         //              ^ variable.parameter
                         //                              ^ punctuation.special
    VertexOut out;
    // <- type
    out.position = u.mvp * float4(in[id].position, 1.0);
    //  ^ property
    //                     ^ constructor
    p->count = nullptr;
    //^ operator
    //         ^ constant.builtin
    return shade(out, true);
    // <- keyword.return
    //     ^ function.call
    //                ^ boolean
}

[[kernel]] void blur(texture2d<float, access::read> src [[texture(0)]],
//^ attribute
//              ^ function
//                   ^ type.builtin
//                             ^ type.builtin
//                                    ^ module
//                                            ^ constant.builtin
//                                                  ^ variable.parameter
                     threadgroup float *tmp [[threadgroup(0)]]) {
                     // <- keyword.storage
                     //                       ^ attribute
    constexpr sampler s(filter::linear);
    // <- keyword.modifier
    //        ^ type.builtin
    float4 c = src.sample(s, metal::float2(0.5)) * max(a, MAX_VALUE);
    //             ^ function.method.call
    //                       ^ module
    //                            ^ punctuation.delimiter
    //                                             ^ function.builtin
    //                                                    ^ constant
    if (c.a < 0.1) { static_assert(ok); }
    // <- keyword.conditional
    // ^ punctuation.bracket
    //      ^ operator
    //               ^ keyword
    for (int i = 0; i < 4; i++) sum += sizeof(this) + values[i];
    // <- keyword.repeat
    //                                 ^ keyword.operator
    //                                        ^ variable.builtin
    //                                                ^ variable
    print("a\n", 'b');
    //     ^ string
    //      ^ string.escape
    //           ^ character
}

device float *slot(int i) { }
//            ^ function
