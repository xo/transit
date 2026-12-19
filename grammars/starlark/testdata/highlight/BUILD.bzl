load("@rules_cc//cc:defs.bzl", "cc_library")
# <- keyword.import
#    ^ string

# A rule of a library.
# <- comment
cc_library(
# <- function.call
    name = "lib",
    # <- variable.parameter
    #    ^ operator
    srcs = glob(["*.cc"]),
    #      ^ function.builtin
    visibility = None,
    #            ^ constant.builtin
)

MAX_COPIES = 3
# <- constant

def _impl(ctx, *args):
# <- keyword.function
#   ^ function
#         ^ variable.parameter
#               ^ variable.parameter
    for f in ctx.files.srcs:
    # <- keyword.repeat
    #     ^ keyword.operator
    #            ^ variable.member
        if f.basename.endswith(".h"):
        # <- keyword.conditional
        #             ^ function.method.call
            continue
    return [DefaultInfo(files = depset([]))]
    # <- keyword.return
    #       ^ function.call
