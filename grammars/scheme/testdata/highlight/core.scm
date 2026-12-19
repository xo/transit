#lang racket/base
; <- keyword.directive

;; A comment.
; <- comment

(require racket/list)
;^ keyword.import
;        ^ variable

(define limit 10)
;^ keyword.function
;       ^ variable
;             ^ number

(define (greet name #:greeting [greeting "Hello"])
;^ keyword.function
;        ^ function
;              ^ variable.parameter
;                   ^ string.special.symbol
;                                        ^ string
  (when (string? name)
  ;^ keyword.conditional
  ;      ^ function.call
    (printf "~a, ~a!\n" greeting name)))
    ;^ function.builtin
    ;               ^ string.escape

(map (lambda (x y) (* x y)) '(1 2) `(3 ,z))
;     ^ keyword.function
;             ^ variable.parameter
;                           ^ punctuation.special
;                                  ^ punctuation.special
;                                      ^ punctuation.special

(let loop ([i 0])
;^ keyword
;    ^ function
  (if (and (< i limit) #t)
  ;^ keyword.conditional
  ;    ^ keyword.operator
  ;                    ^ boolean
      (loop (+ i 1))
      #\a))
      ; <- character

(struct point (x y) #:transparent)
;^ keyword.function
;       ^ type

#;(ignored form) #rx"a+" #(1 2)
; <- comment
;                ^ string.regexp
;                        ^ punctuation.bracket

(for/list ([x (in-range 3)]) x)
;^ keyword.repeat
