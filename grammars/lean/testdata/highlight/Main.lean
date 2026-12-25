import Mathlib.Data.Nat
-- <- keyword.import
--     ^ module
--                  ^ module
open Nat in
-- <- keyword.import
--   ^ module
--       ^ keyword
/-- A tree. -/
-- <- comment.documentation
structure Point (α β : Type) where -- text
-- <- keyword.type
--        ^ type
--              ^ punctuation.bracket
--               ^ variable.parameter
--                 ^ variable.parameter
--                   ^ punctuation.delimiter
--                     ^ type.builtin
--                           ^ keyword
--                                 ^ comment
  | leaf : Point
--^ punctuation.delimiter
  --^ constructor
class has_add (α : Type)
-- <- keyword.type
--    ^ type
@[simp, inline] private def size (p : Point) : Nat :=
-- <- punctuation.bracket
--^ attribute
--      ^ attribute
--              ^ keyword.modifier
--                      ^ keyword
--                          ^ function
--                                ^ variable.parameter
--                                    ^ type
--                                             ^ type
--                                                 ^ punctuation.delimiter
  p.x + this * 1.5 - 0xFF
 --^ variable.member
  --  ^ operator
  --    ^ variable.builtin
  --           ^ number.float
  --                 ^ number
theorem Nat.foo : ∀ x, x ≤ _ :=
-- <- keyword
--      ^ module
--          ^ function
--                ^ keyword
--                       ^ operator
--                         ^ character.special
  by ring <;> norm_num [h, (by decide)] at h
  -- ^ function.builtin
  --      ^ operator
  --          ^ function.builtin
  --                    ^ variable
  --                     ^ punctuation.delimiter
--^ keyword
  --                           ^ function.builtin
  --                                    ^ keyword
  · positivity
--^ punctuation.special
  --^ function.builtin
  sorry
--^ keyword.exception
lemma nat.bar : f (n := 1) = fun x => { y := x, z := true }
-- <- keyword
--       ^ function
--                 ^ variable.parameter
--                           ^ keyword.function
--                               ^ variable.parameter
--                                      ^ variable.member
--                                                   ^ boolean
--                                    ^ punctuation.bracket
def go := for i in s"" do if a then return ⟨λ y, y⟩ else throw e
--  ^ function
--        ^ keyword.repeat
--                        ^ keyword.conditional
--                                  ^ keyword.return
--                                         ^ punctuation.bracket
--                                          ^ keyword.function
--                                            ^ variable.parameter
--                                                       ^ keyword.exception
#eval s!"a {b} \n" ++ "c\t" ++ r"\d" ++ 'e'
-- <- keyword.directive
--    ^ string
--         ^ punctuation.special
--          ^ variable
--           ^ punctuation.special
--             ^ string.escape
--                    ^ string
--                      ^ string.escape
--                             ^ string
--                                      ^ character
notation ` ⊕ ` := `Nat.add
-- <- keyword
--       ^ string.special
--                ^ string.special.symbol
attribute [local simp] foo
-- <- keyword
--         ^ keyword.modifier
attribute [ext] foo
--         ^ attribute
namespace Foo
-- <- keyword.import
--        ^ module
end Foo
-- <- keyword
--  ^ module
