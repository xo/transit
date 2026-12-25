#!/usr/bin/env hhvm
namespace App\Models;
// <- keyword.import
//        ^ module
//                  ^ punctuation.delimiter
use namespace HH\Lib\{C, Vec};
//            ^ module
//               ^ module
//                       ^ type
//                   ^ punctuation.bracket
new module app.users {}
//  ^ keyword.import
newtype UserId as int = int;
// <- keyword.type
//      ^ type
//             ^ keyword.operator
//                ^ type.builtin
<<__EntryPoint, Foo('a')>>
// <- punctuation.bracket
//^ attribute
//              ^ attribute
//                  ^ string
final class User extends Model {
// <- keyword.modifier
//    ^ keyword.type
//          ^ type
//                       ^ type
  const int MAX = 0x10;
//^ keyword.modifier
//          ^ constant
//                ^ number
  attribute string title @required;
//^ keyword
//          ^ type.builtin
//                       ^ operator
//                        ^ attribute
  category %flow;
//^ keyword
  public async function gen<T>(int $id, vec<int> $ids): Awaitable<void> {
//       ^ keyword.coroutine
//             ^ keyword.function
//                      ^ function
//                             ^ type.builtin
//                                 ^ variable.parameter
//                                               ^ variable.parameter
//                                                      ^ type
    $n = await $this->load($id);
//  ^ variable
//       ^ keyword.coroutine
//             ^ variable.builtin
//                    ^ function.method.call
    return $this->name ?? null;
//  ^ keyword.return
//                ^ property
//                     ^ operator
//                        ^ constant.builtin
    if ($x is int) { throw new Foo(true); }
//  ^ keyword.conditional
//         ^ keyword.operator
//                   ^ keyword.exception
//                         ^ keyword.operator
//                             ^ constructor
//                                 ^ boolean
    foreach ($xs as $x) { echo __CLASS__; }
//  ^ keyword.repeat
//                        ^ keyword
//                             ^ constant.builtin
    $m = $v |> Vec\map($$, $x ==> f($x));
//             ^ module
//                 ^ function.call
//                     ^ variable.builtin
//                         ^ variable.parameter
//                                ^ function.call
    $f = ($a, $b) ==> tuple(isset($a), $b);
//        ^ variable.parameter
//            ^ variable.parameter
//                    ^ function.builtin
//                          ^ function.builtin
    $c = Foo::class . Foo::MAX . Foo::$bar . Boxes#Age;
//            ^ keyword
//                         ^ constant
//                                    ^ property
//                                                ^ constant
    $s = "hi $name {$this->id} {$a[0]}\n";
//        ^ string
//           ^ variable
//                 ^ punctuation.special
//                   ^ variable.builtin
//                         ^ property
//                               ^ variable
//                                    ^ string.escape
    $r = re"/^a+$/i"; # done
//       ^ string.regexp
//                    ^ comment
    $q = <<<SQL
//       ^ string
SELECT 1
SQL;
// <- string
    $p = <div class="a" id={$id}>text {$x}<br /></div>;
//       ^ tag.delimiter
//        ^ tag
//            ^ tag.attribute
//                 ^ operator
//                  ^ string
//                         ^ punctuation.special
//                          ^ variable
//                               ^ none
//                                         ^ tag
//                                            ^ tag.delimiter
  }
}
function main(): void {}
// <- keyword.function
//       ^ function
//               ^ type.builtin
