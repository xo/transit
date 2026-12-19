-- A counter with a reset.
-- <- comment
library ieee;
-- <- keyword.import
--      ^ module
use ieee.std_logic_1164.all;
-- <- keyword.import
--  ^ module
use ieee.numeric_std.all;

entity counter is
-- <- keyword
--     ^ module
  generic (WIDTH : natural := 8);
  --       ^ constant
  --               ^ type.builtin
  --                       ^ operator
  --                          ^ number
  port (
    clk, rst : in  std_logic;
    --         ^ keyword.modifier
    --             ^ type.builtin
    q        : out unsigned(WIDTH - 1 downto 0)
    -- <- variable
    --             ^ type.builtin
  );
end entity counter;
-- <- keyword
--          ^ module

architecture rtl of counter is
-- <- keyword
--           ^ module
--                  ^ module
  type state_t is (IDLE, RUN);
  -- <- keyword.type
  --   ^ type.definition
  signal count : unsigned(WIDTH - 1 downto 0) := (others => '0');
  -- <- keyword.modifier
  --             ^ type.builtin
  --                                                        ^ character
  signal mask  : my_vector;
  --             ^ type
  constant KEY : std_logic_vector(7 downto 0) := X"FF";
  --                                             ^ number

  function inc(v : unsigned) return unsigned is
  -- <- keyword.function
  --       ^ function
  begin
    return v + 1;
    -- <- keyword.return
  end function;
begin
  p1: process (clk, rst)
  -- <- label
  --  ^ keyword
  begin
    if rst = '1' then
    -- <- keyword.conditional
      count <= (others => '0');
    ELSIF Rising_Edge(clk) AND clk'event THEN
    -- <- keyword.conditional
    --    ^ function.builtin
    --                     ^ keyword.operator
    --                            ^ attribute
      count <= inc(count);
      --       ^ function.call
    end if;
  end process p1;
  --          ^ label

  q <= count when TRUE else to_unsigned(0, WIDTH);
  --              ^ boolean
  --                        ^ function.builtin
  u1: reg port map (d => count, q => open);
  -- <- label
  --  ^ module
  assert WIDTH > 0 report "bad width" severity error;
  -- <- keyword.exception
  --                      ^ string
end architecture rtl;
