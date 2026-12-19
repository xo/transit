;;; init.el --- My configuration  -*- lexical-binding: t -*-
; <- comment

(require 'cl-lib)
;^ keyword.import
;        ^ punctuation.special
;         ^ module

(defvar my-count 0
;^ keyword
;       ^ variable.global
;                ^ number
  "A count.")
  ; <- string

(defun my-greet (name &optional greeting)
;^ keyword.function
;      ^ function
;                ^ variable.parameter
;                     ^ keyword.modifier
  "Say hello to NAME."
  (interactive "sName: ")
  ;^ keyword
  (when (stringp name)
  ;^ keyword.conditional
  ;      ^ function.call
    (message "%s, %s!\n" (or greeting "Hello") name)))
    ;^ function.builtin
    ;                ^ string.escape
    ;                     ^ keyword.operator

(use-package magit
;^ keyword.import
;            ^ module
  :bind ("C-x g" . magit-status))
  ; <- string.special.symbol

(global-set-key (kbd "C-c a") #'org-agenda)
;                             ^ punctuation.special

(setq my-list `(1 ,my-count) my-char ?a my-flag nil)
;^ keyword
;             ^ punctuation.special
;                 ^ punctuation.special
;                                    ^ character
;                                               ^ constant.builtin

(dolist (x '(1 2 3)) (insert x) [a b])
;^ keyword.repeat
;                               ^ punctuation.bracket
