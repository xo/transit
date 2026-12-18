<?php
// <- tag
namespace App\Models;
// <- keyword.import
//        ^ module

use Foo\Bar as Baz;
// <- keyword.import
//          ^ keyword

#[Route("/users")]
// <- punctuation.bracket
//^ attribute
final class User extends Model
// <- keyword.modifier
//    ^ keyword
//          ^ type
//                       ^ type
{
    public const MAX = 10;
    //           ^ constant
    //                 ^ number
    private ?string $name = null;
    //       ^ type.builtin
    //              ^ variable
    //                      ^ constant.builtin

    public function find(int $id, $opts = []): ?self
    //     ^ keyword.function
    //              ^ function
    //                   ^ type.builtin
    //                       ^ variable.parameter
    //                            ^ variable.parameter
    {
        $user = new User($id);
        //      ^ keyword
        //          ^ constructor
        $this->name = "id $id and {$this->name}\n";
        // <- variable.builtin
        //     ^ property
        //            ^ string
        //                 ^ variable
        //                        ^ punctuation.special
        //                                     ^ string.escape
        $n = (int) $value . strlen('x # y');
        //   ^ type.builtin
        //                ^ operator
        //                  ^ function
        //                         ^ string
        foreach ($this->items as $item) {
        // <- keyword.repeat
        //                    ^ keyword
            $item?->save();
            //      ^ function.method
        }
        $sql = <<<SQL
        //     ^ string
            SELECT 1
            SQL;
        return self::create(fn($x) => $x * 2);
        // <- keyword.return
        //     ^ type.builtin
        //           ^ function.method
        //                  ^ keyword.function
        //                     ^ variable.parameter
    }
}
?>
<p>Hello</p>
