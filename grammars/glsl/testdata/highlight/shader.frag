#version 450 core
// <- keyword.directive
//       ^ number
#define MAX_LIGHTS 4
// <- keyword.directive
//      ^ constant
#define SQ(x) ((x) * (x))
//      ^ function.macro

layout(location = 0) in vec2 uv;
// <- keyword
//     ^ attribute
//                   ^ keyword.storage
//                      ^ type.builtin
layout(location = 0) out vec4 FragColor;
//                       ^ type.builtin

/* The lights of the scene. */
// <- comment
struct Light {
// <- keyword.type
//     ^ type
    vec3 position;
    //   ^ variable
    float intensity;
    // <- type.builtin
};

layout(std140, binding = 1) uniform Lights {
//     ^ attribute
//                          ^ keyword.storage
//                                  ^ type
    Light lights[MAX_LIGHTS];
    // <- type
    //           ^ constant
};

uniform sampler2D albedo;
//      ^ type.builtin

vec3 shade(vec3 n, Light light) {
// <- type.builtin
//   ^ function
//              ^ variable.parameter
//                       ^ variable.parameter
    float d = max(dot(n, light.position), 0.0);
    //        ^ function.builtin
    //                         ^ property
    //                                    ^ number
    return light.position * d;
    // <- keyword.return
}

void main() {
// <- type.builtin
//   ^ function
    vec4 c = texture(albedo, uv);
    //       ^ function.builtin
    if (c.a < 0.1) discard;
    // <- keyword.conditional
    //      ^ operator
    //             ^ keyword.exception
    for (int i = 0; i < MAX_LIGHTS; ++i) {
    // <- keyword.repeat
        c.rgb += shade(vec3(1.0), lights[i]);
        //       ^ function.call
        //             ^ constructor
    }
    bool ok = true;
    //        ^ boolean
    gl_FragDepth = c.length();
    // <- variable.builtin
    //               ^ function.method.call
    FragColor = c;
}
