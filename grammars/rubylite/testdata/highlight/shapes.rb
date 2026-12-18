require 'json'
# <- function.method.builtin
#       ^ string

module Shapes
# <- keyword
#      ^ constructor
  class Point < Struct
  # <- keyword
  #     ^ constructor
    attr_reader :x, :y
    # <- function.method.builtin
    #           ^ string.special.symbol
    MAX = 10
    # <- constant
    #     ^ number

    def initialize(x, y = 0, *rest, key: 1, &blk)
    # <- keyword.function
    #   ^ function.method
    #              ^ variable.parameter
    #                 ^ variable.parameter
    #                         ^ variable.parameter
    #                               ^ variable.parameter
    #                                        ^ variable.parameter
      @x = x
      # <- property
      $stdout.write "point #{x + 1}\n"
      # <- variable.global
      #       ^ function.method
      #             ^ string
      #                    ^ punctuation.special
      #                      ^ variable
      #                            ^ escape
    end
    # <- keyword

    def self.origin = new(0, 0)
    #   ^ variable.builtin
    #        ^ function.method

    private
    # <- keyword

    def valid?
    #   ^ function.method
      return x > 0 && !y.nil? unless x.nil?
      # <- keyword.return
      #                       ^ keyword.conditional
    end
  end
end

items.each do |item, (k, v)|
#          ^ keyword
#              ^ variable.parameter
#                     ^ variable.parameter
  puts item&.name, nil
  # <- function.method.builtin
  #          ^ function.method
  #                ^ constant.builtin
end

doubled = items.map { |n| n * 2 }.select(&:even?)
#                      ^ variable.parameter
#                                        ^ operator
#                                         ^ string.special.symbol
words = %w[a b] + [/ab+c/i, a / b]
#       ^ string
#                  ^ string.special.regex
#                             ^ operator
h = { name: "x", "k" => true }
#     ^ string.special.symbol
#                    ^ operator
#                       ^ constant.builtin
sql = <<~SQL.strip
#     ^ string
#            ^ function.method
  SELECT 1
SQL
# <- string
