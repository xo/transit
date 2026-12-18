{ pkgs ? import <nixpkgs> { }, lib, ... }@args:
# <- punctuation.bracket
# ^ variable.parameter
#      ^ operator
#        ^ function.builtin
#               ^ string.special.path
#                              ^ variable.parameter
#                                   ^ punctuation.special
#                                        ^ operator
#                                         ^ variable.parameter
#                                             ^ punctuation.delimiter

let
# <- keyword
  /* A block comment. */
# ^ comment
  version = "1.2.${toString minor}\n";
# ^ property
#         ^ operator
#           ^ string
#                ^ punctuation.special
#                  ^ function.builtin
#                                 ^ string.escape
#                                    ^ punctuation.delimiter
  src = ./src/main.c;
#       ^ string.special.path
  url = https://example.com/a.tar.gz;
#       ^ string.special.url
  inherit (pkgs) stdenv fetchurl;
# ^ keyword.import
#                ^ property
  add = x: y: x + y;
#       ^ variable.parameter
#          ^ variable.parameter
#               ^ operator
in
# <- keyword
rec {
# <- keyword
  meta.description = ''
# ^ variable
#      ^ property
#                    ^ string
    Text with ${version} and ''${escaped}.
#               ^ variable
#                            ^ string.escape
  '';
  buildInputs = with pkgs; [ gcc ] ++ lib.optional (x != null) x;
#               ^ keyword
#                                  ^ operator
#                                         ^ variable.member
#                                                        ^ constant.builtin
  ok = assert builtins.isAttrs { }; if a.b or false then 1.5 else -2; # done
#      ^ keyword.debug
#             ^ variable.builtin
#                                   ^ keyword.conditional
#                                          ^ keyword.operator
#                                             ^ boolean
#                                                   ^ keyword.conditional
#                                                        ^ number
#                                                                     ^ comment
}
