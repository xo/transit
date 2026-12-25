trigger AccountTrigger on Account (before insert, after update) {
// <- keyword.type
//      ^ type.definition
//                     ^ keyword
//                        ^ type
//                                 ^ keyword.modifier
//                                        ^ keyword
//                                                ^ keyword.modifier
    if (Trigger.isBefore) {
    //  ^ type
    //          ^ property
        Shapes.of(List<Shape.Point>.class);
        //                   ^ type
        switch on Trigger.operationType {
        // <- keyword.conditional
            when BEFORE_INSERT { Handler.run(Trigger.new); }
            // <- keyword.conditional
            //   ^ constant
            //                                       ^ keyword.operator
        }
    }
}
