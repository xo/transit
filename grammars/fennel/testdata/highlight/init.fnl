;;; A module.
; <- comment.documentation
;; Plain.
; <- comment
(import-macros {: when-not} :my.macros)
; <- punctuation.bracket
;^ keyword.import
;               ^ operator
;                 ^ variable
;                           ^ string.special.symbol
(local http (require :socket.http))
;^ keyword
;      ^ variable
;            ^ keyword.import

(fn add [a ?b _ & rest]
;^ keyword.function
;   ^ function
;        ^ variable.parameter
;          ^ variable.parameter
;             ^ character.special
;               ^ operator
  (print "a\n" (+ a 1) ...))
  ;^ function.builtin
  ;        ^ string.escape
  ;             ^ operator
  ;                 ^ number
  ;                    ^ variable.builtin

(λ M.run [self] (when (not self.on) (self:start nil true 2.5)))
;^ keyword.function
;    ^ function
;         ^ variable.parameter
;                ^ keyword.conditional
;                      ^ keyword.operator
;                          ^ variable.builtin
;                               ^ variable.member
;                                         ^ function.method.call
;                                               ^ constant.builtin
;                                                   ^ boolean
;                                                        ^ number.float
(fn M:stop [x] (string.format "%d" x))
;      ^ function
;               ^ module.builtin
;                      ^ function.call
(each [k v (pairs t)] (go k #(+ $1 $)))
;^ keyword.repeat
;                      ^ function.call
;                           ^ punctuation.special
;                               ^ variable.builtin
(macro twice [x] `(do ,x ,x))
;      ^ function
;                ^ punctuation.special
;                     ^ punctuation.special
