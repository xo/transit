resource "aws_instance" "web" {
# <- type
#        ^ string
#                       ^ string
#                             ^ punctuation.bracket
  ami   = data.aws_ami.ubuntu.id
  # <- variable.member
  #     ^ operator
  #       ^ variable.builtin
  #            ^ variable.member
  count = var.enabled ? 1 : 0
  #     ^ operator
  #       ^ variable.builtin
  #                   ^ operator
  #                     ^ number
  name  = "web-${var.env}-%{ if x }a%{ endif }"
  #       ^ string
  #            ^ punctuation.special
  #              ^ variable.builtin
  #                   ^ variable.member
  #                     ^ punctuation.special
  #                       ^ punctuation.special
  #                          ^ keyword.conditional
  #                                     ^ keyword.conditional
  ids   = [for s in var.list : upper(s) if s != ""]
  #        ^ keyword.repeat
  #            ^ variable
  #              ^ keyword.repeat
  #                            ^ function.builtin
  #                                     ^ keyword.conditional
  #                                          ^ operator
  ok    = !true && null == false # a comment
  #       ^ operator
  #        ^ boolean
  #             ^ operator
  #                ^ constant.builtin
  #                                ^ comment
  f     = my_func("a\n", 1.5)
  #       ^ function.call
  #                 ^ string.escape
  #                      ^ number
  tags = {
    Name = "web"
    # <- variable.member
  }
  policy = <<-EOF
    {"a": 1}
  EOF
  # <- punctuation.delimiter
}
