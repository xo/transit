#!/usr/bin/perl
# <- comment
use strict;
# <- keyword.import
#   ^ module
use POSIX qw(floor ceil);
#         ^ string

my %h = (name => 'x', count => 2);
# <- keyword.storage
#  ^ variable
#        ^ string.special.key
#             ^ operator
#                ^ string
#                              ^ number
my @list = split /,/, $str;
#          ^ function.builtin
#                ^ string.regex
#                     ^ variable
my $n = $#list + 1;
#       ^ variable
print "Hello $name, $h{count} items\n";
# <- function.builtin
#     ^ string
#            ^ variable
#                   ^ variable
#                                  ^ string.escape
if ($line =~ m{^(\w+)}i) { $x =~ s/a/b/g; }
# <- keyword.conditional
#         ^ operator
#            ^ string.regex
#                                 ^ string.regex
my $r = $x / 2 % 3;
#          ^ operator
#              ^ operator
sub greet {
# <- keyword.function
#   ^ function
    my ($self, %args) = @_;
    #                   ^ variable.builtin
    return $self->{name} . $args{x}->[0];
    # <- keyword.return
    #            ^ operator
    #              ^ string.special.key
    #                            ^ string.special.key
}
my $obj = Foo::Bar->new(a => 1);
#         ^ type
#                   ^ function.method.call
while (my $l = <STDIN>) { chomp $l; }
# <- keyword.repeat
#              ^ variable.builtin
print <<"EOF";
#     ^ string
Hello $name
EOF
# <- string
my $s = q{a {b} c} . ${ $ref };
#       ^ string
#                    ^ punctuation.special
if ($a eq $b and not $c) { }
#      ^ keyword.operator
#            ^ keyword.operator

=pod

Some documentation.

=cut

print "done";
# <- function.builtin
