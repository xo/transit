# Greet a person.
# <- comment
function greet --argument name
# <- keyword.function
#        ^ function
#              ^ variable.parameter
    set -l msg "Hello, $name\$"
    # <- function.builtin
    #   ^ variable.parameter
    #      ^ variable
    #          ^ string
    #                  ^ variable
    #                       ^ string.escape
    if test (count $argv) -gt 0; and not set -q quiet
    # <- keyword.conditional
    #  ^ function.builtin
    #       ^ punctuation.bracket
    #        ^ function.builtin
    #              ^ variable.builtin
    #                     ^ variable.parameter
    #                         ^ number
    #                            ^ keyword.operator
        echo $msg | string upper > out.txt 2>&1
        # <- function.builtin
        #         ^ operator
        #                        ^ operator
    else if test -d ~/bin
    # <- keyword.conditional
    #    ^ keyword.conditional
        return 1
        # <- keyword.return
    end
    # <- keyword
    for f in *.txt
    # <- keyword.repeat
    #   ^ variable
    #     ^ keyword
        git add 'file name'
        # <- function.call
        #       ^ string
    end
end
