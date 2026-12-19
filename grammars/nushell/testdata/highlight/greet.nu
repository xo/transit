# Greet a person.
# <- comment
def greet [name: string, --loud (-l)] {
# <- keyword.function
#   ^ function
#          ^ variable.parameter
#                ^ type
#                        ^ variable.parameter
    let msg = $"Hello, ($name)!\n"
    # <- keyword.storage
    #   ^ variable
    #       ^ operator
    #         ^ string
    #                  ^ punctuation.special
    #                   ^ variable
    #                          ^ string.escape
    if $loud { $msg | str upcase } else { $msg }
    # <- keyword.conditional
    #  ^ variable
    #        ^ punctuation.bracket
    #               ^ operator
    #                 ^ function.call
    #                                ^ keyword.conditional
}

ls ./src | where size > 10kb and name =~ 'rs' | each {|it| $it.name }
# <- function.call
#  ^ string.special.path
#        ^ operator
#          ^ function.call
#                     ^ operator
#                       ^ number
#                            ^ keyword.operator
#                                     ^ operator
#                                        ^ string
#                                                       ^ variable.parameter
#                                                           ^ variable
#                                                              ^ variable.member
let user = {name: "Ann", age: 30, admin: true}
#           ^ property
#                                        ^ boolean
for x in 1..3 { print $x }
# <- keyword.repeat
#   ^ variable
#     ^ keyword.operator
#         ^ operator
$env.PATH | first
# <- variable.builtin
#   ^ variable.member
