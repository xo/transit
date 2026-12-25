package com.example.game.ui {
// <- keyword.import
//      ^ module
//          ^ module
//                  ^ module
//                       ^ module
    import flash.display.Sprite;
    //                   ^ type
    import flash.events.*;
    //                  ^ operator

    /** The main class. */
    // <- comment.documentation
    [SWF(width="800", backgroundColor="0xFFFFFF")]
    // <- punctuation.bracket
    //^ attribute
    public final class Main extends Sprite implements IGame {
    // <- keyword.modifier
    //           ^ keyword.type
    //                 ^ type
        [Bindable]
        // ^ attribute
        public static const MAX_COUNT:int = 0xFF;
        //            ^ keyword.storage
        //                  ^ constant
        //                           ^ punctuation.delimiter
        //                            ^ type.builtin
        //                                  ^ number
        private var pos:Point = null;
        //          ^ variable
        //              ^ type
        //                      ^ constant.builtin
        private var names:Vector.<String> = new Vector.<String>();
        //                      ^ operator
        //                                  ^ keyword.operator

        public function Main(count:uint = 1, ...rest) {
        //     ^ keyword.function
        //              ^ function
        //                   ^ variable.parameter
        //                                      ^ variable.parameter
            super();
            // <- variable.builtin
            addEventListener(MouseEvent.CLICK, onClick);
            // <- function.call
            //               ^ type
            //                          ^ constant
            stage.addChild(new Sprite());
            //    ^ function.method.call
            //                 ^ constructor
        }

        public function get score():int { return _score; }
        //              ^ keyword.function
        //                  ^ function
        //                                ^ keyword.return

        override protected function onClick(e:MouseEvent):void {
        //                                                ^ type.builtin
            for each (var item:Object in items) {
            //  ^ keyword.repeat
                if (item.done == false || isNaN(item.x)) break;
                // <- keyword.conditional
                //       ^ property
                //               ^ boolean
                //                        ^ function.builtin
            }
            try { trace("a\tb"); } catch (err:Error) {}
            // <- keyword.exception
            //          ^ string
            //            ^ string.escape
            //                            ^ variable.parameter
            var o:Object = {id: 1, "k": undefined};
            //              ^ property
            //                     ^ property
            //                          ^ constant.builtin
            var f:Function = function(a:int, ...args):void {};
            //                        ^ variable.parameter
            //                                  ^ variable.parameter
            var re:RegExp = /^a+$/i; // a line
            //              ^ string.regexp
            //                       ^ comment
            use namespace mx_internal;
            // <- keyword.import
            id = xml.@id;
            //       ^ attribute
            return;
        }
    }
}
