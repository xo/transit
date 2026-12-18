defmodule MyApp.User do
# <- keyword
#         ^ module
#               ^ module
#                    ^ keyword
  @moduledoc """
  # <- attribute
  #          ^ string.documentation
  A user of the application.
  """
  use Ecto.Schema
  # <- keyword.import
  import Ecto.Changeset, only: [cast: 3]
  #                      ^ string.special.symbol
  #                             ^ string.special.symbol

  @spec name(t) :: String.t()
  # <- attribute
  #             ^ operator
  #                       ^ function.call
  def name(%{first: f} = user, opts \\ []) when is_map(user) do
  # <- keyword.function
  #   ^ function
  #        ^ operator
  #                                 ^ operator
  #                                        ^ keyword.operator
  #                                             ^ function.call
    greeting = "Hello #{f}! # not a comment"
    #          ^ string
    #                 ^ punctuation.special
    #                   ^ variable
    #                           ^ string
    list = 'chars' ++ [?a, ?\n]
    #      ^ string
    #                  ^ character
    Enum.map(list, &(&1 * 2))
    # <- module
    #    ^ function.call
    #              ^ operator
    |> Enum.filter(fn x -> x > 0.5e3 end)
    # <- operator
    #              ^ keyword.function
    #                          ^ number.float
    #                                ^ keyword
    ~r/a+\/b/i
    # <- string.regexp
    ~s(text (nested)) <> ~w[a b c]a
    # <- string.special
    #                 ^ operator
    #                    ^ string.special
    if opts, do: :ok, else: :"quoted atom"
    # <- keyword.conditional
    #        ^ string.special.symbol
    #            ^ string.special.symbol
    #                       ^ string.special.symbol
    case {:ok, 0xFF} do
    # <- keyword.conditional
    #          ^ number
      {:ok, _val} -> nil
      #     ^ comment.unused
      #              ^ constant.builtin
      _ -> true
      #    ^ boolean
    end
    # <- keyword
    greeting.length
    #        ^ variable.member
    __MODULE__ # a comment
    # <- constant.builtin
    #          ^ comment
  end
end
