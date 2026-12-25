# A comment
# <- comment
package app.rbac
# <- keyword.import
#       ^ module
#          ^ punctuation.delimiter
#           ^ property
import data.roles as r
# <- keyword.import
#      ^ variable.builtin
#                 ^ keyword.operator
#                    ^ module
default allow := false
# <- keyword
#       ^ function
#             ^ operator
#                ^ boolean
allow if {
# <- function
#     ^ keyword.conditional
#        ^ punctuation.bracket
  input.user == "a\n"
# ^ variable.builtin
#       ^ property
#            ^ operator
#               ^ string
#                 ^ string.escape
  some x in xs
# ^ keyword.repeat
#      ^ variable.parameter
#        ^ keyword.operator
#           ^ variable
  count(x) > 12
# ^ function.builtin
#            ^ number
  contains(x, `b`)
# ^ function.builtin
#             ^ string
  json.is_valid(x); foo(null)
#      ^ function.method.call
#                 ^ punctuation.delimiter
#                   ^ function.call
#                       ^ constant.builtin
}
deny contains msg if true
# <- function
#    ^ keyword
#             ^ variable
violation[msg] { msg := {"a": 1} }
# <- function
#                         ^ property
f(x) := 1
# <- function
g := $"a {x}"
# <- function
#      ^ string
#        ^ punctuation.special
#         ^ variable
h = 2
# <- function
k(x) = 3 if x
# <- function
#           ^ variable
ok[id] if id
# <- function
