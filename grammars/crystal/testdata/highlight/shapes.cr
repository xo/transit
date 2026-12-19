# Shapes and their areas.
# <- comment
require "json"
# <- keyword.import
#       ^ string

@[Link("m")]
# <- attribute
# ^ attribute
abstract class Shape
# <- keyword.modifier
#        ^ keyword.type
#              ^ type
  getter name : String?
  # <- function.builtin
  #      ^ variable
  #             ^ type

  def initialize(@name : String? = nil, scale = 1.5_f64)
  # <- keyword.function
  #   ^ function.method
  #              ^ variable.parameter
  #                                ^ constant.builtin
  #                                     ^ variable.parameter
  #                                             ^ number.float
  end

  def self.unit : Int32
  #   ^ variable.builtin
  #        ^ function.method
    MAX_SIZE // 2
    # <- constant
    #        ^ operator
  end
end

shapes = [1, 2].map { |x| x * 2 }
#               ^ function.method
#                      ^ variable.parameter
names = shapes.select(&.even?).join(", ")
#              ^ function.method
#                     ^ punctuation.delimiter
#                        ^ function.method
{% if flag?(:linux) %}
# <- punctuation.special
#  ^ keyword.conditional
#           ^ string.special.symbol
  puts "on #{name}!\n", 'c', /a+/i, {key: true}
  # <- function.builtin
  #    ^ string
  #        ^ punctuation.special
  #                ^ string.escape
  #                     ^ character
  #                          ^ string.regexp
  #                                   ^ string.special.symbol
  #                                       ^ constant.builtin
{% end %}
