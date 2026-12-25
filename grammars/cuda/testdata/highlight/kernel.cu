#include <cuda_runtime.h>
// <- keyword.import
//       ^ string
#define BLOCK 256
// <- keyword.directive
//      ^ constant
#define SQ(x) ((x) * (x))
//      ^ function.macro
#error not ready
//     ^ string

/* A kernel. */
// <- comment
__constant__ float table[16];
// <- keyword.storage
//           ^ type.builtin
//                       ^ number

template <typename T>
// <- keyword
//        ^ keyword.type
//                 ^ type
__global__ void saxpy(int n, float a, const float *x, T *__restrict__ y) {
// <- keyword.storage
//         ^ type.builtin
//              ^ function
//                        ^ variable.parameter
//                                 ^ variable.parameter
//                                    ^ keyword.modifier
//                                                 ^ variable.parameter
//                                                       ^ keyword.modifier
    __shared__ float4 tmp[BLOCK];
    // <- keyword.storage
    //         ^ type.builtin
    //                    ^ constant
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    //      ^ variable.builtin
    //               ^ property
    //                                ^ variable.builtin
    __syncthreads();
    // <- function.builtin
    if (i < n) y[i] = a * x[i];
    // <- keyword.conditional
    // ^ punctuation.bracket
    //    ^ operator
    //         ^ variable
    for (;;) { size_t k = NULL; continue; }
    // <- keyword.repeat
    //         ^ type
    //                    ^ constant.builtin
}

namespace app {
// <- keyword.type
//        ^ module
class Pool final : public Base {
// <- keyword.type
//    ^ type
//         ^ keyword.modifier
//                        ^ type
    __host__ __device__ float4 get() { return this->p; }
    // <- keyword.storage
    //                         ^ function
    //                                 ^ keyword.return
    //                                        ^ variable.builtin
    //                                            ^ operator
    std::string name() { throw 'x'; }
    //          ^ function
    //                   ^ keyword.exception
    //                         ^ character
};
}

[[nodiscard]] Foo make(int n);
// <- punctuation.special
//^ attribute
//                ^ function
float4 *Pool::slot() { goto done; }
//            ^ function.call
//                          ^ label
Foo *slot() { }
//   ^ function
void Pool::clear() { }
//   ^ module
//         ^ function
import app;
// <- keyword.import

int main() {
//  ^ function
    dim3 grid((N + 255) / 256);
    // <- type.builtin
    cudaError_t e = cudaMalloc(&d, n * sizeof(float));
    // <- type.builtin
    //              ^ function.builtin
    //                                 ^ keyword.operator
    if (e != cudaSuccess) printf("%s\n", "a"s);
    //       ^ constant.builtin
    //                    ^ function.call
    //                            ^ string
    //                              ^ string.escape
    //                                      ^ string.special
    saxpy<<<grid, BLOCK>>>(n, 2.0f, x, y);
    // <- function.call
    //   ^ punctuation.special
    //                 ^ punctuation.special
    //                        ^ number
    std::vector<float> v; bool ok = true;
    // <- module
    // ^ punctuation.delimiter
    //   ^ type
    //                              ^ boolean
    v.push_back(app::Mode::FAST + app::Kind);
    //^ function.method.call
    //                     ^ constant
    //                                 ^ type
    co_await f;
    // <- keyword.coroutine
}
