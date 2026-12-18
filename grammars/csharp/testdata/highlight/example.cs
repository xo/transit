using System.Linq;
// <- keyword.import
//    ^ module
//           ^ module

namespace App.Models;
// <- keyword.type
//        ^ module

[Serializable, Obsolete("old")]
// <- punctuation.bracket
//^ attribute
//             ^ attribute
public sealed record Person(string Name, int Age);
// <- keyword.modifier
//            ^ keyword.type
//                   ^ type
//                          ^ type.builtin
//                                 ^ variable.parameter

/// <summary>A point.</summary>
// <- comment.documentation
public class Point : IComparable<Point>
//           ^ type
//                   ^ type
{
    public int X { get; init; }
    //     ^ type.builtin
    //               ^ keyword

    public async Task<int> CountAsync(int min)
    //     ^ keyword.coroutine
    //                     ^ function.method
    {
        var q = from x in xs where x > 0 select x * 2;
        // <- type.builtin
        //      ^ keyword
        //                   ^ keyword
        var s = $"Hello {Name,5} {{ok}}\n";
        //      ^ string
        //              ^ punctuation.special
        //                        ^ string.escape
        //                              ^ string.escape
        var v = @"C:\path ""quoted""" + """raw""";
        //      ^ string
        //                ^ string.escape
        //                              ^ string
        items[0] = 1_000UL + 0xFF + 2.5m;
        // <- variable
        //         ^ number
        if (s is not null && true)
        // <- keyword.conditional
        //    ^ keyword.operator
        //              ^ constant.builtin
        //                   ^ boolean
            Console.WriteLine('x');
            // <- type
            //      ^ function.method.call
            //                ^ character
        return await Task.FromResult(this.Count);
        // <- keyword.return
        //     ^ keyword.coroutine
        //                           ^ variable.builtin
        //                                ^ property
    }
}

#region Helpers
// <- keyword.directive
//      ^ comment
