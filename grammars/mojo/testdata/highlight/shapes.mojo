#!/usr/bin/env mojo
# A comment.
from std.memory import UnsafePointer, memcpy
# <- keyword.import
#    ^ module
#        ^ module
#               ^ keyword.import
#                      ^ type
from memory import memcpy
#    ^ module
#                  ^ variable
from std.a.b import c
#          ^ module
#                   ^ variable
from memory import Span
#                  ^ type
import math as m
#      ^ module
#           ^ keyword.import
alias MAX_SIZE = 0xFF
# <- keyword.modifier
#     ^ constant
#                ^ number
@align(64)
# <- attribute
#      ^ number
struct Vec[size: Int, T: Copyable](Sized):
# <- keyword.type
#      ^ type.definition
#          ^ type.parameter
#                ^ type.builtin
#                     ^ type.parameter
#                        ^ type
#                                  ^ type
    """The docs \t."""
#   ^ string
#               ^ string.escape
    var data: List[Self.T]
#   ^ keyword.modifier
#       ^ variable
#             ^ type.builtin
#                  ^ type.builtin
#                       ^ type
    fn __init__(out self, owned data: Int, *, n: Int = 0):
#   ^ keyword.function
#      ^ function
#               ^ keyword.modifier
#                   ^ variable.builtin
#                         ^ keyword.modifier
#                               ^ variable.parameter
#                                     ^ type.builtin
#                                             ^ variable.parameter
        self.data = data^
#       ^ variable.builtin
#            ^ variable.member
#                   ^ variable
#                       ^ operator
    fn make[n: Int](ref [o] x: Int, *args: Int) raises -> Int:
#      ^ function
#           ^ type.parameter
#                   ^ keyword.modifier
#                           ^ variable.parameter
#                                    ^ variable.parameter
#                                               ^ keyword.exception
#                                                      ^ operator
        return Self(x, y=2)
#       ^ keyword.return
#              ^ constructor
#                      ^ variable.parameter
def main(a, b: fn(Int) capturing -> None):
# <- keyword.function
#   ^ function
#        ^ variable.parameter
#                      ^ keyword.modifier
#                                   ^ constant.builtin
    def inner(*args: Int): pass
#              ^ variable.parameter
    vectorize[f, 4](n)
#   ^ function.call
#            ^ punctuation.bracket
    p.load[width=4](0)
#     ^ function.method.call
#          ^ variable.parameter
    print(t"n {x + 1} {{", len(l), sep="")
#   ^ function.builtin
#         ^ string
#             ^ punctuation.special
#              ^ variable
#                     ^ string.escape
#                          ^ function.builtin
#                                  ^ variable.parameter
    for ref x in xs: await go()
#   ^ keyword.repeat
#       ^ keyword.modifier
#             ^ keyword.operator
#                  ^ punctuation.delimiter
#                    ^ keyword.coroutine
#                          ^ function.call
    x = f(g[1](2), p.load[4](0), p.MAX, p.go())
#         ^ function.call
#                    ^ function.method.call
#                                  ^ constant
#                                         ^ function.method.call
    if x and True: pass
#   ^ keyword.conditional
#        ^ keyword.operator
#            ^ boolean
#                  ^ keyword
    ...
#   ^ punctuation.special
