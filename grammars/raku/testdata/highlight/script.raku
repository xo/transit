use v6.d;
# <- keyword.import
#   ^ number
use Test;
#   ^ module

#| Says hello.
# <- comment.documentation
sub greet(Str $name, :$greeting = 'Hello') {
# <- keyword.function
#   ^ function
#         ^ type
#             ^ variable
#                                 ^ string
    say "$greeting, $name!\n";
    # <- function.builtin
    #    ^ variable
    #                     ^ string.escape
    return True;
    # <- keyword.return
    #      ^ constant.builtin
}

class Point is export {
# <- keyword.type
#     ^ type
#           ^ keyword
    has $.x = 0;
    # <- keyword.storage
    #   ^ variable.member
    method norm(--> Num) { sqrt($.x ** 2) }
    # <- keyword.function
    #      ^ function
    #                      ^ function.builtin
}

my %h = name => 'x', count => 2;
# <- keyword.storage
#  ^ variable
#       ^ string.special.key
#            ^ operator
for 1..10 -> $i {
# <- keyword.repeat
#     ^ operator
#            ^ variable.parameter
    next if $i %% 2;
    # <- keyword.repeat
    #    ^ keyword.conditional
    #          ^ operator
}
@list.map(*.uc).grep({ .chars > 1 }).say;
#     ^ function.method.call
#                         ^ function.method.call
#                                    ^ function.method.call
my @w = <a b c>;
#       ^ string
$s ~~ s:g/a/b/ if $s ~~ /\d+/;
#     ^ string.regexp
#                       ^ string.regexp
say %*ENV<HOME>, $_, %h<name>, :verbose;
#   ^ variable.builtin
#                ^ variable.builtin
#                       ^ string
#                              ^ string.special.symbol
my @r = @w.map(-> $v { $v ~ 1 });
#                 ^ variable.parameter
