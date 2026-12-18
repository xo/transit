(ns my.app
; <- punctuation.bracket
;^ keyword.import
;   ^ module
  (:require [clojure.string :as str]))
  ;  ^ string.special.symbol
  ;          ^ variable

;; A comment.
; <- comment

(def ^:dynamic *limit* 10)
;^ keyword.function
;    ^ punctuation.special
;     ^ string.special.symbol
;              ^ variable
;                      ^ number

(defn ^:private greet "Says hello." [name & {:keys [x]}]
;^ keyword.function
;     ^ punctuation.special
;               ^ function
;                     ^ string
;                                    ^ variable.parameter
;                                         ^ operator
  (when-let [s (str "Hello, " name "\n")]
  ;^ keyword.conditional
  ;             ^ function.builtin
  ;                                 ^ string.escape
    (my-print s \a 1/2 nil true)))
    ;^ function.call
    ;           ^ character
    ;              ^ number
    ;                  ^ constant.builtin
    ;                      ^ boolean

(defrecord Point [x y])
;          ^ type

(map #(+ % 1) #{1 2} #"[a-z]+" @state #'foo/bar #_(ignored form))
;    ^ punctuation.bracket
;        ^ variable.builtin
;             ^ punctuation.bracket
;                    ^ string.regexp
;                              ^ punctuation.special
;                                     ^ punctuation.special
;                                                ^ comment

`(let [x# ~y] ~@body) #inst "2024-01-01"
; <- punctuation.special
; ^ keyword
;         ^ punctuation.special
;             ^ punctuation.special
;                     ^ attribute

(fn
  ([a] a)
  ; ^ variable.parameter
  ([a b] (if a b nil)))
  ;   ^ variable.parameter
  ;       ^ keyword.conditional
