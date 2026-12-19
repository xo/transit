:- module(family, [grandparent/2]).
% <- operator
%  ^ keyword.import
%         ^ string.special.symbol
:- dynamic counter/1.
%  ^ keyword.directive

% A comment.
% <- comment

parent(tom, "Bob").
% <- function
%     ^ punctuation.bracket
%      ^ string.special.symbol
%           ^ string
%                 ^ punctuation.delimiter

grandparent(X, Z) :-
% <- function
%           ^ variable
%                 ^ operator
    parent(X, Y),
    % <- function.call
    %           ^ punctuation.delimiter
    parent(Y, Z).

len([], 0).
len([_|T], N) :- len(T, M), N is M + 1, !.
%    ^ variable.builtin
%     ^ punctuation.delimiter
%                ^ function.call
%                              ^ keyword.operator
%                                    ^ number
%                                       ^ keyword

greet :- format("Hello~n", []), nl, true.
% <- function
%        ^ function.builtin
%                    ^ string
%                                   ^ constant.builtin
/* A block
   comment. */
% <- comment
