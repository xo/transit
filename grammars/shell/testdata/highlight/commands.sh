FOO=bar ls -la "$HOME/a b" 'raw' > out.txt 2>&1 | grep -v x
# <- variable
#       ^ function.call
#          ^ variable.parameter
#              ^ string
#               ^ variable
#                          ^ string
#                                ^ operator
#                                          ^ operator
#                                               ^ operator
#                                                 ^ function.call
echo $(date +%s) ${x:-def} $1 `uname` 42 # a comment
# <- function.builtin
#    ^ punctuation.special
#      ^ function.call
#                ^ punctuation.special
#                  ^ variable
#                          ^ variable.builtin
#                             ^ string.special
#                                     ^ number
#                                        ^ comment
if [ -f "$f" ]; then
# <- keyword.conditional
#  ^ punctuation.bracket
#    ^ operator
#             ^ punctuation.delimiter
#               ^ keyword.conditional
  echo yes
fi
# <- keyword.conditional
for i in a b c; do echo "$i"; done
# <- keyword.repeat
#   ^ variable
#     ^ keyword
#               ^ keyword.repeat
#                             ^ keyword.repeat
case "$1" in
# <- keyword.conditional
#         ^ keyword
  start|stop) echo s ;;
#      ^ operator
#           ^ punctuation.bracket
#                    ^ punctuation.delimiter
esac
# <- keyword.conditional
greet() {
# <- function
#       ^ punctuation.bracket
  local n=$((1 + 2))
# ^ function.builtin
#            ^ number
#              ^ operator
}
# <- punctuation.bracket
function bye { echo bye; }
# <- keyword.function
#        ^ function
cat <<EOF > file
hello $name
EOF
# <- label
while ! grep -q x f; do sleep 1; done
# <- keyword.repeat
#     ^ keyword
#       ^ function.call
#                       ^ function.call
