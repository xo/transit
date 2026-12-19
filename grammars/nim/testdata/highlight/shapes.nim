## Shapes and their areas.
# <- comment.documentation
import std/[math, strutils]
# <- keyword.import
#      ^ module

const MaxShapes = 16
# <- keyword.storage
#     ^ type
#                 ^ number

type
# <- keyword.type
  Shape* = ref object of RootObj
  #        ^ keyword.type
  #                   ^ keyword.conditional
    name: string
    #     ^ type.builtin

proc area*(s: Shape, scale = 1.5'f32): float {.inline.} =
# <- keyword.function
#    ^ function
#        ^ operator
#          ^ variable.parameter
#             ^ type
#                            ^ number.float
#                                             ^ punctuation.special
#                                               ^ attribute
  result = PI * s.name.len.float
  # <- variable.builtin
  #        ^ constant
  #               ^ variable.member

func greet(name: string): string = fmt"hello {name}\n"
# <- keyword.function
#    ^ function
#          ^ variable.parameter
#                                     ^ string

for i in 0 ..< 10:
# <- keyword.repeat
#     ^ keyword.operator
#          ^ operator
  if i mod 2 == 0 and not true:
  # <- keyword.conditional
  #    ^ keyword.operator
  #                       ^ boolean
    echo greet("x"), 'c', nil
    #    ^ function.call
    #                ^ character
    #                     ^ constant.builtin
  #[ a block comment ]#
  # <- comment
