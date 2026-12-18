FROM golang:1.23-alpine AS build
# <- keyword
#    ^ string.special
#                       ^ keyword
#                          ^ label
ARG VERSION=1.0
# <- keyword
#   ^ property
ENV PATH="/go/bin:$PATH" LEGACY=0
#   ^ property
#        ^ string
#                 ^ variable
#                        ^ property
#                               ^ number
env NAME value
# <- keyword
#   ^ variable
COPY --from=build --chmod=644 /out/app /app
# <- keyword
#    ^ variable.parameter
#                 ^ variable.parameter
CMD ["/app", "serve"]
# <- keyword
#   ^ punctuation.bracket
#    ^ string
#          ^ punctuation.delimiter
EXPOSE 8080/tcp 9090
#      ^ number
#               ^ number
LABEL version=${VERSION:-dev}
#     ^ property
#             ^ variable
HEALTHCHECK --interval=30s CMD curl -f http://localhost/
# <- keyword
#           ^ variable.parameter
#                          ^ keyword
ONBUILD RUN make
# <- keyword
#       ^ keyword
RUN <<EOF
apt-get update
EOF
# <- label
