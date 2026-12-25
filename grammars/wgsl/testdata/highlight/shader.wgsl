enable f16;
// <- keyword.directive
//     ^ type.builtin
#import bevy_pbr::mesh_functions
// <- keyword.directive
//      ^ module
//              ^ punctuation.delimiter
#import "util.wgsl"
//      ^ string

/* The camera. /* nested */ */
// <- comment
struct Camera {
// <- keyword.type
//     ^ type
    @builtin(position) pos: vec4<f32>,
    // <- attribute
    //  ^ attribute
    //       ^ constant.builtin
    //                 ^ property
    //                    ^ punctuation.delimiter
    //                      ^ type.builtin
    //                           ^ type.builtin
    @location(1) @interpolate(flat, either) index: u32,
    //                        ^ constant.builtin
    //                              ^ constant.builtin
    light: light_t,
    //     ^ type
}

alias Colors = array<Light, 4>;
// <- keyword.type
//    ^ type
//             ^ type.builtin
//                   ^ type

@group(#{MATERIAL}) @binding(0) var<storage, read_write> data: array<u32>;
//     ^ keyword.directive
//                              ^ keyword
//                                  ^ keyword.modifier
//                                           ^ keyword.modifier
@group(0) @binding(1) var tex: texture_storage_2d<rgba8unorm, write>;
//     ^ number
//                             ^ type.builtin
//                                                ^ constant.builtin
//                                                            ^ keyword.modifier
const pi = 3.14159;
//    ^ constant
override size: u32 = MAX_SIZE;
//       ^ constant
//                   ^ constant

@fragment
//^ attribute
fn shade(in: VertexOut, tex: texture_storage_2d<r32float, read>) -> light_t {
// <- keyword.function
// ^ function
//       ^ variable.parameter
//                                                        ^ keyword.modifier
//                                                               ^ operator
//                                                                  ^ type
//                                                                          ^ punctuation.bracket
    let d = max(dot(in.normal, light.dir), 0.0);
    // <- keyword
    //      ^ function.builtin
    //                 ^ property
    if (d < 0.1) { discard; }
    // <- keyword.conditional
    //             ^ keyword.exception
    for (var i = 0; i < 4; i++) {
    // <- keyword.repeat
        c += blend(vec4f(1.0), Light(d));
        //   ^ function.call
        //         ^ constructor
        //                     ^ constructor
    }
    let ok = true;
    //       ^ boolean
    return c;
    // <- keyword.return
}
