module Main exposing (main)
-- <- keyword.import
--     ^ module

import Html exposing (Html, div, text)
-- <- keyword.import
--     ^ module
--          ^ keyword.import
import Html.Attributes as Attr
--          ^ module
--                        ^ module

{-| The state of the page.
-}
type alias Model =
-- <- keyword.type
--   ^ keyword.type
--         ^ type
    { count : Int, name : String }
    --^ variable.member
    --      ^ punctuation.delimiter
    --        ^ type

type Msg
-- <- keyword.type
--   ^ type
    = Increment
    --^ constructor

view : Model -> Html Msg
-- <- function
--     ^ type
--              ^ type
view model =
    case model.count of
    -- <- keyword.conditional
    --         ^ variable.member
        0 ->
        -- <- number
            text "none\n"
            --   ^ string
            --         ^ string.escape
        _ ->
        -- <- character.special
            div [] [ text (String.fromInt model.count) ]
            --                    ^ function.call
            --             ^ module
