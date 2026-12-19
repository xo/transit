# Count the words of each line.
# <- comment
BEGIN { FS = ":"; total = 0 }
# <- label
#       ^ variable.builtin
#          ^ operator
#            ^ string
#                 ^ variable
#                         ^ number

function max(a, b) {
# <- keyword.function
#        ^ function
#            ^ variable.parameter
#               ^ variable.parameter
    return a > b ? a : b
    # <- keyword.return
}

/^#/ { next }
# <- string.regex
#      ^ keyword
$1 ~ /x+/ && NF > 0 {
# <- variable.builtin
#  ^ operator
#    ^ string.regex
    n = $2 / 2 / 3
    #      ^ operator
    #          ^ operator
    for (i = 1; i <= NF; i++) count[$i]++
    # <- keyword.repeat
    #    ^ variable
    if ($1 in seen) next
    # <- keyword.conditional
    #      ^ keyword.operator
    printf "%s: %d\n", $1, length($0)
    # <- function.builtin
    #             ^ string.escape
    #                      ^ function.builtin
    sub(/a/, "b")
    # <- function.builtin
    #   ^ string.regex
}
