%% A module of shapes.
% <- comment
-module(shapes).
% <- keyword.directive
% ^ keyword.directive
%       ^ module
-export([area/1, start/0]).
%        ^ string.special.symbol
%            ^ operator
%             ^ number
-define(PI, 3.14159).
%       ^ constant.macro
%           ^ number.float
-record(point, {x = 0, y = 0 :: integer()}).
%       ^ type
%               ^ string.special.symbol

-spec area({circle, number()}) -> float().
% ^ keyword.directive
%     ^ function
%                                 ^ type
area({circle, R}) ->
% <- function
%     ^ string.special.symbol
%             ^ variable
%                 ^ operator
    ?PI * R * R;
area(#point{x = X} = P) when X > 0 ->
% <- function
%    ^ punctuation.special
%     ^ type
%           ^ variable.member
%                       ^ keyword.conditional
    io:format("~p ~s~n", [P#point.x, "a % b"]),
    % <- module
    %  ^ function.call
    %          ^ string.special
    %         ^ string
    %                             ^ variable.member
    %                                 ^ string
    Bin = <<16#FF:8, $a, $\n, "x">>,
    %     ^ punctuation.bracket
    %       ^ number
    %                ^ character
    %                    ^ character
    M = #{key => 'quoted atom', 2 => 2.5e3},
    %             ^ string.special.symbol
    %                                ^ number.float
    F = fun(A) -> A * ?PI end,
    %   ^ keyword.function
    %                 ^ constant.macro
    %                     ^ keyword
    case X rem 2 of
    % <- keyword.conditional
    %      ^ keyword.operator
    %            ^ keyword.conditional
        0 -> true;
        %    ^ boolean
        _ -> self()
        %    ^ function.builtin
    end.
    %  ^ punctuation.delimiter

start() ->
    try
    % <- keyword.exception
        receive
        % <- keyword.conditional
            {msg, Pid} -> Pid ! ok
            %                 ^ operator
        after 1000 -> timeout
        % <- keyword.exception
        end
    catch
        error:Reason -> {error, Reason}
    end.
