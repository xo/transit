# A person.
# <- comment
@0xdbb9ad1f14bf0b36;
# <- label
using Cxx = import "/capnp/c++.capnp";
# <- keyword.import
#     ^ module
#         ^ operator
#           ^ keyword.import
#                  ^ string
using Date = import "date.capnp".Date;
#     ^ type
#                                ^ type
$Cxx.namespace("a::b\n");
# <- punctuation.special
# ^ attribute
#             ^ punctuation.bracket
#                   ^ string.escape
struct Person {
# <- keyword.type
#      ^ type
  name @0 :Text;
# ^ property
#      ^ label
#          ^ type.builtin
#              ^ punctuation.delimiter
  phones @1 :List(Phone) = [(number = "1")];
#            ^ type.builtin
#                 ^ type
#                            ^ property
  job :union {
# ^ property
#      ^ keyword.type
    struct @2 :Bool = true;
#   ^ property
#                     ^ boolean
    none @3 :Void = void;
#                   ^ constant.builtin
    size @4 :Float32 = inf;
#                      ^ number
    key @5 :Data = 0x"a1 40";
#                  ^ string.special
  }
}
enum Kind {
  mobile @0;
# ^ constant
}
enum Other @0xdbb9ad1f14bf0b37 {
  import @0;
# ^ constant
}
interface File extends(Node) {
#              ^ keyword.modifier
  read @0 (start :UInt64 = 0) -> (data :Data);
# ^ function.method
#          ^ variable.parameter
#                          ^ number
#                             ^ operator
#                                 ^ variable.parameter
  write @1 Bytes -> stream;
# ^ function.method
#                   ^ keyword.modifier
}
const limit :Int32 = 10;
# <- keyword
#     ^ constant
const other :Int32 = .limit;
#                     ^ variable
annotation unit(field) :Text;
# <- keyword
#          ^ attribute
