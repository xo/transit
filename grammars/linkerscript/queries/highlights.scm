; The highlights of the small grammar of linker scripts. xo wrote this file
; (D145). It uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; section from the order of the items. When two patterns capture one node,
; the last one counts, so a pattern for a place comes after the pattern for
; the node.

(comment) @comment

[
  (string)
  (system_lib_string)
] @string

(number) @number

(operator) @operator

">" @operator

[
  ","
  ";"
  ":"
] @punctuation.delimiter

[
  "("
  ")"
  "{"
  "}"
] @punctuation.bracket

(preproc_directive) @keyword.directive

(preproc_include
  (preproc_directive) @keyword.import)

(name) @variable

; The name of a section, as in .text or .rodata.*.
((name) @string.special.symbol
  (#match? @string.special.symbol "^\\.[A-Za-z_*]"))

; A name with a wildcard or a path is a pattern of files, as in *crt0.o.
((name) @string.special.path
  (#match? @string.special.path "^[^.].*[*?/]|^[*?/]"))

; The section whose content the linker drops, and the location counter.
((name) @variable.builtin
  (#any-of? @variable.builtin "." "/DISCARD/"))

(keyword) @keyword

(keyword
  "INCLUDE") @keyword.import

(keyword
  [
    "PROVIDE"
    "PROVIDE_HIDDEN"
    "HIDDEN"
    "ASSERT"
  ]) @function.builtin

(keyword
  [
    "AS_NEEDED"
    "COPY"
    "DSECT"
    "EXCLUDE_FILE"
    "FILEHDR"
    "INFO"
    "INPUT_SECTION_FLAGS"
    "KEEP"
    "NOLOAD"
    "ONLY_IF_RO"
    "ONLY_IF_RW"
    "READONLY"
    "REVERSE"
    "SORT"
    "SORT_BY_ALIGNMENT"
    "SORT_BY_INIT_PRIORITY"
    "SORT_BY_NAME"
    "SORT_NONE"
    "TYPE"
  ]) @keyword.modifier

(keyword
  [
    "PT_DYNAMIC"
    "PT_GNU_EH_FRAME"
    "PT_GNU_PROPERTY"
    "PT_GNU_RELRO"
    "PT_GNU_STACK"
    "PT_INTERP"
    "PT_LOAD"
    "PT_NOTE"
    "PT_NULL"
    "PT_PHDR"
    "PT_SHLIB"
    "PT_TLS"
  ]) @constant.builtin

(function) @function.builtin

; The start and the length of a memory region, as in ORIGIN = 0.
((function) @property
  .
  (operator)
  (#any-of? @property "ORIGIN" "LENGTH" "org" "len"))

(call
  name: (function) @property
  !arguments
  (#any-of? @property "ORIGIN" "LENGTH" "org" "len"))

; The attributes of a memory region, as in (rx).
((list
  (name) @attribute .)
  .
  ":"
  .
  (call
    name: (function
      "ORIGIN")))

; The memory region of a section, as in > FLASH, and its program header, as
; in :text.
(">"
  .
  (name) @constant)

((block)
  .
  ":"
  .
  (name) @constant)

(">"
  .
  (name)
  .
  ":"
  .
  (name) @constant)

; The parts of a version script, as in global: and local:.
((name) @keyword.modifier
  .
  ":"
  (#any-of? @keyword.modifier "global" "local"))

((name) @keyword
  .
  [
    (string)
    (block)
  ]
  (#eq? @keyword "extern"))

; The name of #define.
((preproc_directive) @keyword.directive
  .
  (name) @constant
  (#match? @keyword.directive "(define|undef|ifn?def)$"))
