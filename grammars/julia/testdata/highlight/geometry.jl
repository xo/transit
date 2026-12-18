module Geometry
# <- keyword
#      ^ module

using LinearAlgebra: norm, dot
# <- keyword.import
#     ^ module
#                  ^ punctuation.delimiter

#= A block comment #= that nests =# here =#
# <- comment

abstract type Shape end
# <- keyword.modifier
#        ^ keyword.type
#             ^ type
#                   ^ keyword

mutable struct Point{T<:Real} <: Shape
# <- keyword.modifier
#       ^ keyword.type
#              ^ type
#                    ^ type
#                     ^ operator
#                       ^ type.builtin
#                                ^ type
    x::T
#    ^ operator
#      ^ type
end

function area(p::Point, n::Int; scale=1.0)
# <- keyword.function
#        ^ function
#             ^ variable.parameter
#                ^ type
#                       ^ variable.parameter
#                               ^ variable.parameter
    for i in 1:n-1
#   ^ keyword.repeat
#         ^ keyword.operator
#            ^ number
#             ^ punctuation.delimiter
#              ^ variable
        s = "value $(p.x) and $name\n"
#         ^ operator
#           ^ string
#                  ^ punctuation.special
#                      ^ variable.member
#                              ^ variable
#                                  ^ string.escape
        m = r"a\d+" * 'c' * :sym
#           ^ string.regexp
#                     ^ character
#                           ^ string.special.symbol
        @inbounds v[i:end] .+= f.(x) .* A'
#       ^ function.macro
#                     ^ keyword
#                          ^ operator
#                              ^ function.call
#                                       ^ variable
#                                        ^ operator
        println(io, "x"; sep=", ")
#       ^ function.builtin
#                        ^ variable.parameter
    end
    return nothing, true, 0x1F
#   ^ keyword.return
#          ^ constant.builtin
#                   ^ boolean
#                         ^ number
end

function Base.show(io::IO, p::Point)
#        ^ module
#             ^ function
    print(io, `ls -l`) # a comment
#             ^ string.special
#                      ^ comment
end

const xs = [1.5e-3, 2_000] .|> sqrt
# <- keyword.modifier
#           ^ number
#                          ^ operator
if x isa Int && !(x in xs) else end
# <- keyword.conditional
#    ^ keyword.operator
#        ^ type.builtin
#                          ^ keyword.conditional
