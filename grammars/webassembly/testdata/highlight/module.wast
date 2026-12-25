;; A module.
;; <- comment
(; a (; nested ;) comment ;)
;; <- comment

(module $math
;; <- punctuation.bracket
;;^ keyword.import
;;      ^ module
  (type $point (struct (field $x (mut f64))))
  ;;^ keyword.type
  ;;    ^ type
  ;;            ^ type.builtin
  ;;                          ^ property
  ;;                              ^ keyword.modifier
  (import "env" "log\n" (func $log (param i32)))
  ;;^ keyword.import
  ;;      ^ string
  ;;                ^ string.escape
  ;;                     ^ keyword.function
  ;;                          ^ function
  ;;                                      ^ type.builtin
  (memory $mem 1 2 shared)
  ;;^ keyword
  ;;      ^ variable
  ;;           ^ number
  ;;               ^ keyword.modifier
  (elem declare func $log)
  ;;    ^ keyword.modifier
  (func $sum (export "sum") (param $n i32) (result i32)
  ;;                                ^ variable.parameter
    (local $p (ref null $point))
    ;;                  ^ type
    (local $q (ref $point))
    ;;             ^ type
    block $done
    ;;    ^ label
      loop $top
      ;; <- keyword.repeat
      ;;   ^ label
        local.get $n
        ;; <- function.builtin
        ;;        ^ variable
        br_if $done
        ;; <- keyword.conditional
        ;;    ^ label
        i32.load offset=8 align=4
        ;;       ^ attribute
        ;;             ^ operator
        ;;              ^ number
        drop
        ;; <- function.builtin
        call $log
        ;; <- keyword
        ;;   ^ function.call
        ref.func $log
        ;; <- function.builtin
        ;;       ^ function.call
      end
      ;; <- keyword
    end
    throw $error
    ;; <- keyword.exception
    return)
    ;; <- keyword.return
  (@custom "note" foo))
  ;;^ attribute
  ;;              ^ variable

(assert_return (invoke "sum" (i32.const 3)) (i32.const 6))
;;^ keyword.debug
