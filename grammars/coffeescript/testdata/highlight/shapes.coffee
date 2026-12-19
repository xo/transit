# Shapes and their areas.
# <- comment
import { pi } from './math'
# <- keyword.import
#             ^ keyword.import
#                  ^ string

class Shape extends Base
# <- keyword.type
#     ^ type
#           ^ keyword.type
#                   ^ type
  constructor: (@name, scale = 1.5) ->
  # <- function
  #             ^ variable.parameter
  #                    ^ variable.parameter
  #                            ^ number.float
  #                                 ^ operator
  area: -> @size * pi
  # <- function
  #        ^ variable.member

square = (x) -> x * x
# <- function
#         ^ variable.parameter
shapes = [new Shape("a"), null]
#         ^ keyword.operator
#             ^ function.call
#                         ^ constant.builtin
for own key, value of shapes when value?
# <- keyword.repeat
#   ^ keyword.repeat
  console.log "#{key}: \n", /a+/g, yes
  #       ^ function.method.call
  #           ^ string
  #            ^ punctuation.special
  #                    ^ string.escape
  #                         ^ string.regexp
  #                                ^ boolean
  total = total / 2 unless key is 'x'
  #             ^ operator
  #                 ^ keyword.conditional
  #                            ^ keyword.operator
`var raw = 1`
# <- embedded
