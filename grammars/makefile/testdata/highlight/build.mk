# Build the program.
# <- comment
CC ?= gcc
# <- variable
#  ^ operator
SRC := $(wildcard src/*.c)
#      ^ punctuation.special
#        ^ function.builtin
OBJ = $(SRC:.c=.o)
#       ^ variable
#          ^ punctuation.delimiter
export PATH := $(HOME)/bin
# <- keyword
#      ^ variable

.PHONY: all clean
# <- constant.builtin
#     ^ operator
#       ^ string.special.path

app: $(OBJ) | dir
# <- function
#  ^ operator
#           ^ operator
#             ^ string.special.path
	@echo "linking $@"
#^ operator
	$(CC) -o $@ $^
ifeq ($(OS),Windows_NT)
# <- keyword.conditional
#    ^ punctuation.bracket
#          ^ punctuation.delimiter
	del app.exe
endif
# <- keyword.conditional

%.o: %.c
	$(CC) -c $< -o $@

-include $(DEPS)
# <- keyword.import
define RULE
# <- keyword.function
#      ^ variable
$(1): $(2)
endef
# <- keyword.function
VERSION != git describe
#       ^ operator
LIST = $(foreach f,$(SRC),$(notdir $f)) $@
#        ^ function.builtin
#                           ^ function.builtin
#                                       ^ variable.builtin
