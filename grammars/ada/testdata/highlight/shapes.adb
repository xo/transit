with Ada.Text_IO; use Ada.Text_IO;
-- <- keyword.import
--   ^ module
--       ^ module
--              ^ punctuation.delimiter
pragma Assertion_Policy (Check);
-- <- keyword.directive
--     ^ attribute

package body Shapes is
-- <- keyword
--           ^ module
   type Color is (Red, Green);
   -- <- keyword.type
   --   ^ type.definition
   --             ^ variable
   type Vector is array (1 .. 3) of Shape;
   --             ^ keyword.type
   --                    ^ number
   --                      ^ operator
   --                               ^ type
   task body Worker is
   --        ^ type.definition
      Limit : constant Natural := 16#FF#;
      --      ^ keyword.modifier
      --               ^ type.builtin
      --                          ^ number
      Item  : Shape;
      --      ^ type
   begin
      null;
      -- <- constant.builtin
   end Worker;

   function "+" (A, B : Shape) return Shape;
   --       ^ function
   --                                 ^ type
   procedure Swap (A : in out Shape; B : in Shape)
   -- <- keyword.function
   --        ^ function
   --              ^ variable.parameter
   --                  ^ keyword.operator
   --                     ^ keyword.modifier
   --                         ^ type
   --                                ^ variable.parameter
   --                                       ^ type
     with Pre => A'First > 0, Post => True;
     --   ^ attribute
     --           ^ attribute
     --                       ^ attribute
     --                               ^ boolean

   function Area (S : Shape) return Float is
   --                               ^ type.builtin
      C : Character := Character'('(');
      --                         ^ punctuation.bracket
      --                          ^ character
      T : Shape := Shape'(others => <>);
      --           ^ type
   begin
      Outer : for I in S'Range loop
      -- <- label
      --      ^ keyword.repeat
      --                ^ attribute
         EXIT Outer when S (I) = 'x';
         -- <- keyword.repeat
         --   ^ label
         --         ^ keyword.conditional
         --              ^ function.call
         --                      ^ character
      end loop Outer;
      Ada.Text_IO.Put_Line (Item => "a ""b""");
      --  ^ property
      --          ^ function.call
      --                    ^ variable.parameter
      --                            ^ string
      <<Again>>
      -- <- punctuation.bracket
      -- ^ label
      return S.Width ** 2;
      -- <- keyword.return
   exception
      when others => raise;
      --             ^ keyword.exception
   end Area;
   --  ^ function
end Shapes;
