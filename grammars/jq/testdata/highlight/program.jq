# The totals of the orders.
# <- comment
import "lib/dates" as dates;
# <- keyword.import
#      ^ string
#                  ^ keyword
#                     ^ module
def total($rate; f): map(f * $rate) | add;
# <- keyword.function
#   ^ function
#         ^ variable.parameter
#                ^ variable.parameter
#                    ^ function.builtin
#                        ^ function.call
#                          ^ operator
#                            ^ variable
def id: .;
#   ^ function
#       ^ variable.builtin
.orders[] | select(.paid and .total > 1.5)
# <- variable.member
#      ^ punctuation.bracket
#                        ^ keyword.operator
#                                     ^ number
| {id, name: .user, "a b": true, if: null, $x}
#  ^ property
#    ^ punctuation.delimiter
#      ^ property
#          ^ punctuation.delimiter
#                   ^ property
#                          ^ boolean
#                                ^ property
#                                    ^ constant.builtin
| if .a then "x\n\(.b)" elif $ENV.A then @base64 "c" else 0 end
# ^ keyword.conditional
#             ^ string
#              ^ string.escape
#                ^ punctuation.special
#                  ^ variable.member
#                    ^ punctuation.special
#                            ^ variable.builtin
#                                        ^ function.macro
| reduce .[] as $i (0; . + $i)
# ^ keyword.repeat
| try dates::parse(.d) catch empty
# ^ keyword.exception
#     ^ module
#            ^ function.call
