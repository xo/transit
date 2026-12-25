# Build it.
# <- comment
project('demo', version: '1.0')
# <- function.builtin
#       ^ string
#               ^ variable.parameter
#                      ^ punctuation.delimiter
cc = meson.get_compiler('c')
# <- variable
#  ^ operator
#    ^ variable.builtin
#         ^ punctuation.delimiter
#          ^ function.method.call
subdir('src')
# <- keyword.import
my_func(1)
# <- function.call
#       ^ number
if a.b and not true
# <- keyword.conditional
#    ^ variable.member
#      ^ keyword.operator
#              ^ boolean
  break
  # <- keyword.repeat
endif
# <- keyword.conditional
testcase expect_error('x')
# <- keyword
endtestcase
foreach k, v : {'a': 1, k: 2}
# <- keyword.repeat
#              ^ punctuation.bracket
#               ^ property
#                       ^ property
endforeach
s = f'x @k@ \n' + 'y'
#   ^ string
#       ^ string.special
#           ^ string.escape
#               ^ operator
s += on ? a : b
# ^ operator
#       ^ operator
#         ^ variable
