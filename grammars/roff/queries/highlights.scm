; The highlights of the roff grammar. xo wrote this file (D145). It uses only
; the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so a pattern for
; a part of a node comes after the pattern for the node.

(comment) @comment

[
  (control)
  (block_end)
] @punctuation.special

; The macros of man, mdoc and the other packages.
(macro_name) @function.macro

; The requests of roff itself.
((macro_name) @keyword.directive
  (#any-of? @keyword.directive
    "ab" "ad" "af" "asciify" "backtrace" "bd" "box" "boxa" "bp" "br" "brp"
    "break" "c2" "cc" "ce" "cf" "cflags" "ch" "char" "class" "close" "color"
    "continue" "cp" "cs" "cu" "da" "defcolor" "di" "do" "ds" "ds1" "dt" "ec"
    "ecr" "ecs" "em" "eo" "ev" "evc" "ex" "fam" "fc" "fchar" "fcolor" "fi"
    "fl" "fp" "fschar" "fspecial" "ft" "ftr" "fzoom" "gcolor" "hc" "hcode"
    "hla" "hlm" "hpf" "hpfa" "hpfcode" "hw" "hy" "hym" "hys" "ig" "in" "it"
    "itc" "kern" "lc" "length" "linetabs" "lf" "lg" "ll" "ls" "lsm" "lt" "mc"
    "mk" "na" "ne" "nf" "nh" "nm" "nn" "nop" "nr" "nroff" "ns" "nx" "open"
    "opena" "os" "output" "pc" "pev" "pi" "pl" "pm" "pn" "po" "ps" "psbb" "ptr"
    "pvs" "rchar" "rd" "return" "rj" "rm" "rn" "rnn" "rr" "rs" "rt" "schar"
    "shc" "shift" "sizes" "sp" "special" "spreadwarn" "ss" "stringdown"
    "stringup" "sty" "substring" "sv" "sy" "ta" "tc" "ti" "tkf" "tl" "tm" "tm1"
    "tmc" "tr" "trf" "trin" "trnt" "troff" "uf" "ul" "unformat" "vpt" "vs"
    "warn" "warnscale" "wh" "write" "writec" "writem" "als" "aln" "as" "as1"
    "de" "de1" "dei" "dei1" "am" "am1" "ami" "ami1"))

((macro_name) @keyword.import
  (#any-of? @keyword.import "so" "mso" "msoquiet" "soquiet"))

((macro_name) @keyword.conditional
  (#any-of? @keyword.conditional "if" "ie" "el"))

((macro_name) @keyword.repeat
  (#any-of? @keyword.repeat "while"))

(argument) @string

; A number with an optional unit, as in .sp 1v.
((argument) @number
  (#match? @number "^[-+]?[0-9.]+[a-zA-Z]?$"))

(condition) @constant

(test) @keyword.operator

(identifier) @function

(variable_name) @variable

(section
  (argument) @markup.heading.1)

(subsection
  (argument) @markup.heading.2)

(title
  (argument) @markup.heading)

(bold_argument) @markup.strong

[
  (bold_macro
    (argument) @markup.strong)
  (strong_call
    (argument) @markup.strong)
  (flag_call
    (argument) @markup.strong)
]

(italic_argument) @markup.italic

[
  (italic_macro
    (argument) @markup.italic)
  (emphasis_call
    (argument) @markup.italic)
]

(parameter_call
  (argument) @variable.parameter)

(name_call
  (argument) @function)

(path_call
  (argument) @string.special.path)

(constant_call
  (argument) @constant)

(literal_call
  (argument) @markup.raw)

[
  (link_macro
    (argument) @markup.link.url)
  (reference_call
    (argument) @markup.link.url)
]

(bold) @markup.strong

(italic) @markup.italic

(font) @punctuation.special

(special_character) @character.special

(variable) @variable

(parameter) @variable.parameter

(brace) @punctuation.bracket

(escape) @string.escape
