# The tasks.
# <- comment
set dotenv-load := true
# <- keyword
#   ^ property
#               ^ operator
#                  ^ boolean
import? 'other.just'
# <- keyword.import
#     ^ operator
#       ^ string.special.path
mod web 'web/mod.just'
# <- keyword.import
#   ^ module
#       ^ string.special.path
alias b := web::build
# <- keyword
#     ^ function
#             ^ punctuation.delimiter
#               ^ function.call
export HOME := env("HOME") / other(x) + "a\n"
# <- keyword.modifier
#      ^ variable
#              ^ function.builtin
#                 ^ punctuation.bracket
#                          ^ operator
#                            ^ function.call
#                                        ^ string
#                                          ^ string.escape
os := if os() == "x" { 'a' } else { 'b' }
#     ^ keyword.conditional
#                    ^ punctuation.bracket
#                            ^ keyword.conditional
rev := `git describe --tags`
#      ^ punctuation.special
#       ^ string.special
f(a) := a
# <- function
# ^ variable.parameter
[group: 'x', private]
# <- punctuation.bracket
# ^ attribute
#       ^ string
#          ^ punctuation.delimiter
#            ^ attribute
@build $mode="debug" *args: b (lint "x") && web::push
# <- operator
# ^ function
#      ^ operator
#       ^ variable.parameter
#           ^ operator
#            ^ string
#                    ^ operator
#                     ^ variable.parameter
#                         ^ punctuation.delimiter
#                           ^ function.call
#                              ^ function.call
#                                   ^ string
#                                        ^ operator
	@cargo build --bin {{mode}} | tee "$log"
#^ operator
#                    ^ punctuation.special
#                      ^ variable
# A comment between two recipes.
script:
	#!/usr/bin/env python3
# ^ keyword.directive
	def f(): return None
