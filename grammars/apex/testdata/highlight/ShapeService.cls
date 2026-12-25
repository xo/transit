/** A service. */
// <- comment.documentation
@RestResource(urlMapping='/shapes/*')
// <- attribute
//            ^ variable.parameter
//                       ^ string
public with sharing class ShapeService extends Base {
// <- keyword.modifier
//     ^ keyword.modifier
//          ^ keyword.modifier
//                  ^ keyword.type
//                        ^ type
//                                     ^ keyword.type
//                                             ^ type
    private static final Integer MAX_ROWS = 200;
    //                   ^ type.builtin
    //                           ^ constant
    //                                      ^ number
    public String name { get; private set; }
    //            ^ variable
    //                   ^ keyword.function
    //                                ^ keyword.function
    public class ShapeException extends Exception {}

    @AuraEnabled(cacheable=true)
    //           ^ variable.parameter
    //                     ^ boolean
    public static List<Account> find(String key, Set<Id> ids) {
    //            ^ type.builtin
    //                 ^ type
    //                          ^ function.method
    //                                      ^ variable.parameter
    //                                           ^ type.builtin
        List<Account> rows = [
            SELECT Id, Name, (SELECT Email FROM Contacts WHERE Id IN ('a'))
            // <- keyword
            //     ^ property
            //                ^ keyword
            //                       ^ property
            //                                  ^ type
            //                                                        ^ string
            FROM Account
            // <- keyword
            //   ^ type
            WHERE Name LIKE :key AND CreatedDate > 2024-01-31T00:00:00Z
            // <- keyword
            //         ^ keyword.operator
            //              ^ punctuation.delimiter
            //               ^ variable
            //                   ^ keyword.operator
            //                                     ^ number
        ];
        if (rows?.size() == 0 || key == null) {
        // <- keyword.conditional
        //      ^ punctuation.delimiter
        //        ^ function.method.call
        //                              ^ constant.builtin
            throw new ShapeException('No\n' + key);
            // <- keyword.exception
            //    ^ keyword.operator
            //        ^ type
            //                          ^ string.escape
        }
        INSERT new Account(Name = this.name);
        // <- keyword
        //                 ^ variable.parameter
        //                        ^ variable.builtin
        //                             ^ property
        Database.insert(rows, AccessLevel.USER_MODE);
        // <- type
        //       ^ function.method.call
        //                                ^ constant
        for (Account a : rows) { continue; }
        // <- keyword.repeat
        //           ^ variable
        //             ^ punctuation.delimiter
        Map<Id, Shape.Point> m = null;
        // <- type.builtin
        return rows;
        // <- keyword.return
    }

    public override void run() {}
    //                   ^ function.method
}
