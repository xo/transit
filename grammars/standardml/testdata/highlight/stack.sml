(* A stack. *)
(* <- comment *)
signature STACK = sig
(* <- keyword *)
(*        ^ module *)
  type 'a t
  (* <- keyword.type *)
  (*   ^ type.parameter *)
  (*      ^ type.definition *)
  val push : 'a * 'a t -> int list
  (*  ^ variable *)
  (*       ^ punctuation.delimiter *)
  (*            ^ operator *)
  (*                 ^ type *)
  (*                      ^ type *)
end

structure Stack :> STACK = struct
(*        ^ module *)
(*                 ^ type *)
  open List
  (* <- keyword.import *)
  (*   ^ module *)
  datatype t = Leaf | Node of t * int
  (*       ^ type.definition *)
  (*           ^ constructor *)
  (*                          ^ type *)
  exception Empty
  (* <- keyword.exception *)
  (*        ^ type *)
end

fun size [] = 0
(* <- keyword.function *)
(*  ^ function *)
(*       ^ punctuation.bracket *)
(*            ^ number *)
  | size (_ :: xs) = 1 + size xs
  (* <- punctuation.delimiter *)
  (* ^ function *)
  (*      ^ character.special *)
  (*        ^ operator *)
and other x = nil
(*  ^ function *)
(*            ^ constant.builtin *)

val twice = fn n => n * 2.5
(*  ^ function *)
(*             ^ variable.parameter *)
(*               ^ punctuation.delimiter *)
(*                      ^ number.float *)
val r = {name = "a\n", tag = #"c"}
(*       ^ variable.member *)
(*              ^ string *)
(*                ^ string.escape *)
(*                           ^ character *)
val s = if true andalso not b then Int.toString (#age r) else map f
(*      ^ keyword.conditional *)
(*         ^ boolean *)
(*              ^ keyword.operator *)
(*                      ^ function.builtin *)
(*                                 ^ module *)
(*                                     ^ function.call *)
(*                                               ^ variable.member *)
(*                                                            ^ function.builtin *)
fun f {name, ...} = 7 mod 2
(*           ^ character.special *)
(*                    ^ keyword.operator *)
val c : string = while x do y
(*      ^ type *)
(*               ^ keyword.repeat *)
fun g (s : Foo.t, b as (n, unit)) = 1
(*             ^ type *)
(*                         ^ type.builtin *)
fun 'a id x = raise Bad
(*  ^ type.parameter *)
(*     ^ function *)
(*            ^ keyword.exception *)
(*                  ^ type *)
val rec loop = fn 0 => {size = 1} | 1 => f
(*      ^ function *)
(*                      ^ variable.member *)
(*                                ^ punctuation.delimiter *)
