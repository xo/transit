#' Add two numbers.
# <- comment.documentation
library(dplyr)
# <- function.builtin
#       ^ module

# A comment.
# <- comment
add <- function(x, y = 2L, ...) {
# <- function
#   ^ operator
#      ^ keyword.function
#               ^ variable.parameter
#                      ^ number
  if (is.na(x) && !is.null(y)) {
# ^ keyword.conditional
#     ^ function.builtin
#              ^ operator
    return(NULL)
#   ^ keyword.return
#          ^ constant.builtin
  }
  for (i in seq_len(3)) next
# ^ keyword.repeat
#        ^ keyword.operator
#                       ^ keyword.repeat
  total <<- x %in% c(1.5e3, 0x1F, 3i, TRUE, NA_integer_, Inf)
#       ^ operator
#             ^ operator
#                           ^ number
#                                     ^ boolean
#                                           ^ constant.builtin
  df$name[[1]] |> nchar()
#   ^ operator
#    ^ variable.member
#              ^ operator
#                 ^ function.call
  path <- r"(C:\dir\file)"
#         ^ string
  msg <- "tab\there"
#            ^ string.escape
  fit <- lm(y ~ x, data = df, na.action = na.omit)
#             ^ operator
#                  ^ variable.parameter
#                             ^ variable.parameter
  stats::sd(x) + `my var`
# ^ module
#      ^ operator
#        ^ function.call
#                ^ variable
  square <- \(n) n^2
# ^ function
#           ^ keyword.function
#             ^ variable.parameter
}
