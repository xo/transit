@tool
# <- attribute
class_name Player
# <- keyword.type
#          ^ type
extends CharacterBody2D
# <- keyword.type
#       ^ type

## Sent when the player is hit.
# <- comment.documentation
signal hit
# <- keyword.type
#      ^ function
signal moved(to: Vector2)
#      ^ function
#            ^ variable.parameter
#                ^ type
enum State { IDLE, RUN = 5 }
# <- keyword.type
#    ^ type
#            ^ constant
#                        ^ number
const speed := 400.0  # a comment
# <- keyword.modifier
#     ^ constant
#           ^ operator
#              ^ number
#                     ^ comment
@export_range(0, 10) var level: int = 0x1F
# <- attribute
#             ^ number
#                    ^ keyword.modifier
#                        ^ variable
#                             ^ punctuation.delimiter
#                               ^ type.builtin
#                                     ^ number
@onready var sprite: Sprite2D = $Body/Sprite2D
#                    ^ type
#                               ^ string.special.path
@onready var score = %Score
#                    ^ string.special.path
var health: float = 1.0:
    get:
    # <- keyword.function
        return health
        # <- keyword.return
    set(value):
    # <- keyword.function
    #   ^ variable.parameter
        health = clamp(value, 0, 10)
        #        ^ function.builtin


static func area(w: float, h := 1) -> float:
# <- keyword.modifier
#      ^ keyword.function
#           ^ function
#                ^ variable.parameter
#                          ^ variable.parameter
#                                  ^ operator
#                                     ^ type.builtin
    if not w and h % 2 == 0 or i%n:
    # <- keyword.conditional
    #  ^ keyword.operator
    #              ^ operator
    #                           ^ operator
    #                            ^ variable
        return w * h * PI
        #              ^ constant.builtin
    for i in range(3):
    # <- keyword.repeat
    #     ^ keyword.operator
    #        ^ function.builtin
        await get_tree().create_timer(1.0).timeout
        # <- keyword.coroutine
        #     ^ function.call
        #                ^ function.method.call
        #                                  ^ variable.member
    match state:
    # <- keyword.conditional
        State.IDLE:
        #     ^ constant
            self.position = Vector2(0, -1)
            # <- variable.builtin
            #    ^ variable.member
            #               ^ constructor
        var x when x > 1:
        #     ^ keyword.conditional
            pass
    assert(w != null, "no \"width\"\n")
    # <- keyword.debug
    #           ^ constant.builtin
    #                 ^ string
    #                     ^ string.escape
    list.map(func(x): return int(x))
    #        ^ keyword.function
    #             ^ variable.parameter
    #                        ^ type.builtin
    play(&"idle", true, String(x), {"a": [1]})
    #    ^ string.special.symbol
    #             ^ boolean
    #                              ^ punctuation.bracket
    pass
    # <- keyword
