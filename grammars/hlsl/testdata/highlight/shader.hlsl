#include "common.hlsli"
// <- keyword.import
//       ^ string
#include <packing.hlsli>
//       ^ string
#define PI 3.14
// <- keyword.directive
//      ^ constant
//         ^ number
#define SQ(x) ((x) * (x))
//      ^ function.macro
#if FOO == 1
// <- keyword.directive
#error not ready
//     ^ string
#endif

/* The camera. */
// <- comment
cbuffer Camera : register(b0, space1) {
// <- keyword.type
//      ^ type
//               ^ attribute
//                        ^ constant.builtin
//                            ^ constant.builtin
    row_major float4x4 view : packoffset(c0);
    // <- keyword.modifier
    //        ^ type.builtin
    //                        ^ attribute
};
Texture2D<float4> albedo : register(t0);
// <- type.builtin
//       ^ operator
//        ^ type.builtin
[[vk::binding(1)]] RWStructuredBuffer<Light> lights;
// <- punctuation.special
//^ module
//    ^ attribute
//                 ^ type.builtin
//                                    ^ type
groupshared float total;
// <- keyword.storage

struct PSInput {
// <- keyword.type
//     ^ type
    float4 pos : SV_Position;
    //           ^ attribute
    float2 uv : TEXCOORD0;
    //          ^ attribute
    uint id : MATERIAL;
    //        ^ attribute
    bool Valid() { return true; }
    //   ^ function
    //                    ^ boolean
};

namespace util { float half1; }
// <- keyword.type
//        ^ module

float4 PSMain(PSInput input, float d : DEPTH) : SV_Target0 {
// <- type.builtin
//     ^ function
//                    ^ variable.parameter
//                                 ^ variable.parameter
//                                              ^ attribute
    float3 c = albedo.Sample(samp, input.uv).rgb * 0.5.xxx;
    //                ^ function.method.call
    //                                   ^ property
    //                                             ^ number
    c = lerp(c, float3(1, 0, 0), shade(c));
    //  ^ function.builtin
    //          ^ constructor
    //                           ^ function.call
    if (c.r > MAX_VALUE) discard;
    // <- keyword.conditional
    // ^ punctuation.bracket
    //        ^ constant
    //                   ^ keyword.exception
    printf("a\n", 'b');
    //      ^ string
    //       ^ string.escape
    //            ^ character
    c = Light::Get(this, NULL);
    //  ^ module
    //       ^ punctuation.delimiter
    //             ^ variable.builtin
    //                   ^ constant.builtin
    return float4(c, 1);
    // <- keyword.return
}

StructuredBuffer<uint> make() { }
//                     ^ function

[numthreads(8, 8, 1)]
//^ attribute
//          ^ number
void CSMain(uint3 id : SV_DispatchThreadID) {
//   ^ function
    [unroll] for (int i = 0; i < 4; ++i) {
    //^ attribute
    //       ^ keyword.repeat
        total += values[i];
        //    ^ operator
        //              ^ variable
    }
}

[maxvertexcount(3)]
void GSMain(triangle PSInput input[3], InputPatch<HSOut, 3> patch) {
//          ^ keyword.modifier
//                                     ^ type.builtin
//                                                ^ type
//                                                          ^ variable.parameter
}

technique11 Main {
// <- keyword
    pass P0 { }
    // <- keyword
}
