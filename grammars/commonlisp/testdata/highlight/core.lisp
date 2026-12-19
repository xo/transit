(defpackage :my-app
;^ keyword.import
;           ^ string.special.symbol
  (:use :cl))
(in-package :my-app)
;^ keyword.import

;;; A comment.
; <- comment

(defparameter *limit* 10)
;^ keyword
;             ^ variable.global
;                     ^ number

(defun greet (name &optional (greeting "Hello"))
;^ keyword.function
;      ^ function
;             ^ variable.parameter
;                  ^ keyword.modifier
;                                       ^ string
  "Says hello."
  (when (stringp name)
  ;^ keyword.conditional
  ;      ^ function.call
    (format t "~a, ~a!~%" greeting name)))
    ;^ function.builtin
    ;       ^ constant.builtin

(mapcar #'1+ '(1 2) `(3 ,x))
;       ^ punctuation.special
;         ^ variable
;            ^ punctuation.special
;                   ^ punctuation.special
;                       ^ punctuation.special

(loop for i from 1 to 10 collect i)
;^ keyword.repeat

(defclass point ()
;^ keyword
;         ^ type
  ((x :initarg :x)))

#+sbcl (sb-ext:quit) #\a #p"/tmp/a.lisp" nil
; <- keyword.directive
;                    ^ character
;                        ^ string.special.path
;                                        ^ constant.builtin
