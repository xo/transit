# A comment
# <- comment
class apache::vhost (
# <- keyword.type
#     ^ type
  String $docroot = '/var/www',
# ^ type.builtin
#        ^ variable
#                 ^ operator
#                   ^ string
  Stdlib::Port $port = 0x50,
# ^ type
#                      ^ number
#                          ^ punctuation.delimiter
  $user = undef,
#         ^ constant.builtin
) inherits apache::params {
# <- punctuation.bracket
# ^ keyword
#          ^ type
  include apache
# ^ function.builtin
#         ^ module
  notice "hi"
# ^ function.builtin
  file { '/etc/motd':
# ^ type
#        ^ string
#                   ^ punctuation.delimiter
    ensure => present,
#   ^ property
#          ^ operator
#             ^ variable
    unless => true,
#   ^ property
#             ^ boolean
  }
  if $facts['os'] =~ /^De/ and $x {
# ^ keyword.conditional
#    ^ variable.builtin
#                 ^ operator
#                    ^ string.regexp
#                          ^ keyword.operator
    $y = "a ${name} $x\n"
#         ^ string
#           ^ punctuation.special
#             ^ variable
#                 ^ punctuation.special
#                   ^ variable
#                     ^ string.escape
  }
  $l.each |$k, $v| { foo($k) }
#    ^ function.method.call
#         ^ punctuation.bracket
#          ^ variable.parameter
#              ^ variable.parameter
#                    ^ function.call
  $l.join(',')
#    ^ function.method.call
  class { 'apache': }
#         ^ type
  $z = lookup('a')
#      ^ function.builtin
}
define apache::site($name) { }
# <- keyword.function
#      ^ function
import 'x'
# <- keyword.import
define other (Any $x) { }
#      ^ function
User <| |> { uid +> 1 }
#    ^ operator
#            ^ property
#                ^ operator
$json = @("EOT":json/n)
  {"a": 1}
  | EOT
# ^ punctuation.delimiter
include ntp
# <- function.builtin
#       ^ module
