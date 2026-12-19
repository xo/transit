# Greet a person.
# <- comment
package require Tcl 8.6
# <- keyword.import
#                   ^ number

proc greet {name {greeting "Hello"}} {
# <- keyword.function
#    ^ function
#           ^ variable.parameter
#                 ^ variable.parameter
#                          ^ string
    set msg "$greeting, $name!\n"
    # <- function.builtin
    #   ^ variable
    #       ^ string
    #        ^ variable
    #                         ^ string.escape
    if {[string length $msg] > 10} {
    # <- keyword.conditional
    #     ^ function.builtin
    #                  ^ variable
    #                        ^ operator
    #                          ^ number
        puts $msg
        # <- function.builtin
    } elseif {$::argc == 0} {
    #   ^ keyword.conditional
    #          ^ variable.builtin
        return -code error "no"
        # <- keyword.return
        #      ^ variable.parameter
    } else {
    #   ^ keyword.conditional
        myproc {*}$args ;# comment
        # <- function.call
        #      ^ operator
        #                ^ comment
    }
}

foreach item $list {
# <- keyword.repeat
    incr count
    #    ^ variable
}
