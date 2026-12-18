cmake_minimum_required(VERSION 3.20)
# <- function.call
#                      ^ constant
set(SOURCES main.c "x ${NAME}.c" [[raw]] $ENV{HOME})
# <- function.call
#   ^ variable
#                  ^ string
#                     ^ punctuation.special
#                       ^ variable
#                                 ^ string
#                                         ^ punctuation.special
#                                              ^ variable
if(NOT DEFINED FOO AND (A OR B))
# <- keyword.conditional
# ^ punctuation.bracket
#  ^ keyword.operator
#                  ^ keyword.operator
#                         ^ keyword.operator
  message(STATUS "on") # done
# ^ function.call
#         ^ constant
#                ^ string
#                      ^ comment
ENDIF()
# <- keyword.conditional
foreach(item IN LISTS SOURCES)
# <- keyword.repeat
#       ^ variable
#            ^ constant
  target_link_libraries(app PRIVATE $<$<CONFIG:Debug>:dbg>)
# ^ function.call
#                                   ^ punctuation.special
#                                     ^ punctuation.special
#                                       ^ function.builtin
#                                             ^ punctuation.delimiter
#                                                    ^ punctuation.delimiter
endforeach()
# <- keyword.repeat
function(my_func arg1 arg2)
# <- keyword.function
#        ^ function
#                ^ variable.parameter
#                     ^ variable.parameter
  return()
# ^ keyword.return
endfunction()
# <- keyword.function
option(USE_X "Use X" ON)
#      ^ variable
#                    ^ boolean
#[[ a bracket comment ]]
