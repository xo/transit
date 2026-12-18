(** A tree of values. *)
(* <- comment.documentation *)
open Printf
(* <- keyword.import *)
(*   ^ module *)
module M = Map.Make (String)
(* <- keyword *)
(*     ^ module *)
(*         ^ module *)

type 'a tree = Leaf | Node of 'a tree * 'a [@@deriving show]
(* <- keyword *)
(*   ^ type.parameter *)
(*      ^ type *)
(*           ^ operator *)
(*             ^ constructor *)
(*                                         ^ attribute *)

let rec size ?(acc = 0) ~f = function
(* <- keyword *)
(*  ^ keyword *)
(*      ^ function *)
(*           ^ operator *)
(*                      ^ label *)
(*                           ^ keyword.function *)
  | Leaf -> acc
  (*     ^ operator *)
  | Node (l, _) -> size ~acc:(acc + 1) ~f l
  (*         ^ character.special *)

let area (r : float) = 3.14 *. r *. r
(*  ^ function *)
(*            ^ type *)
(*                     ^ number.float *)
(*                          ^ operator *)

let () =
  let s = {|raw "text" (* no comment *)|} in
  (*      ^ string *)
  (*                    ^ string *)
  let c = 'x' and d = "a\n" in
  (*      ^ character *)
  (*                    ^ string.escape *)
  Printf.printf "%s %c\n" s c;
  (* <- module *)
  (*     ^ variable *)
  (*                         ^ punctuation.delimiter *)
  if List.length [ 1; 2 ] > 0 then print_endline "yes" else ();
  (* <- keyword.conditional *)
  (*                          ^ keyword.conditional *)
  match `Red with
  (*    ^ constructor *)
  | `Red -> raise Not_found
  (*        ^ function.builtin *)
  | _ -> for i = 0 to 9 do ignore i done
  (*     ^ keyword.repeat *)
  (*               ^ keyword.repeat *)
  (*                                ^ keyword.repeat *)

let x = [%test 1] land 0xFF lor 1_000L
(*       ^ attribute *)
(*                ^ keyword.operator *)
(*                     ^ number *)
let f = fun x -> x = true
(*      ^ keyword.function *)
(*          ^ variable.parameter *)
(*                   ^ boolean *)
