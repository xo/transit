from .models import Point as P
# <- keyword.import
#    ^ punctuation.delimiter
#     ^ variable.member
#            ^ keyword.import
#                   ^ module
#                         ^ keyword.import
import os
#      ^ module

MAX_SIZE = 10  # a comment
# <- constant
#        ^ operator
#          ^ number
#              ^ comment


@dataclass(frozen=True)
# <- attribute
#          ^ variable.parameter
#                 ^ boolean
class Shape(Base):
# <- keyword
#     ^ type
#           ^ variable
    def area(self, scale: float = 1.0) -> float:
    # <- keyword.function
    #   ^ function
    #        ^ variable.builtin
    #              ^ variable.parameter
    #                     ^ type.builtin
    #                                  ^ operator
        return self.width * scale
        # <- keyword.return
        #           ^ variable.member


async def main(*args, **kwargs):
# <- keyword.coroutine
#         ^ function
#               ^ variable.parameter
#                       ^ variable.parameter
    text = f"{name!r:>10} and {{x}}\n"
    #      ^ string
    #        ^ punctuation.special
    #         ^ variable
    #                         ^ string.escape
    #                              ^ string.escape
    pattern = r"\d+"
    #         ^ string
    if x is not None and len(items) > 0:
    # <- keyword.conditional
    #    ^ keyword.operator
    #       ^ keyword.operator
    #           ^ constant.builtin
    #                    ^ function.builtin
        await os.path.join("a", "b")
        # <- keyword.coroutine
        #             ^ function.method.call
    for i in range(3):
    # <- keyword.repeat
    #     ^ keyword.operator
    #        ^ function.builtin
        yield Point(x=i)
        # <- keyword.return
        #     ^ constructor
    try:
    # <- keyword.exception
        pass
    except ValueError as err:
    # <- keyword.exception
    #      ^ variable
    match command:
    # <- keyword.conditional
        case "go":
        # <- keyword.conditional
            print(...)
            # <- function.builtin
            #     ^ punctuation.special
