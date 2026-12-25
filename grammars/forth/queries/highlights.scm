; The highlights of the small Forth grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar puts each word that it knows in a node for its group, such as
; control or compiler, so most patterns find one group. A predicate that tests
; the text of a word starts its regular expression with (?i), because Forth
; reads a word in any case. When two patterns capture one node, the last one
; counts, so a pattern for a place comes after the pattern for the node.

(comment) @comment

; A comment of the documentation in Gforth, as in \G text.
((comment) @comment.documentation
  (#match? @comment.documentation "^\\\\[gG]"))

(word) @variable

(number) @number

((number) @number.float
  (#match? @number.float "^[+-]?[0-9]+([.][0-9]*)?[eE]"))

(boolean) @boolean

; The words of the standard that move the items of the stacks, use memory,
; print or read text.
((word) @function.builtin
  (#match? @function.builtin
    "^(?i)(#|##|#>|#s|,|-rot|[.]|[.]r|[.]s|2>r|2drop|2dup|2nip|2over|2r>|2r@|2rot|2swap|2tuck|3drop|3dup|<#|>body|>in|>number|>r|[?]dup|accept|align|aligned|allocate|allot|base|bl|bounds|bye|c,|cell|cell[+]|cells|char[+]|chars|cmove|cmove>|compare|count|cr|d[.]|decimal|definitions|depth|drop|dup|emit|environment[?]|erase|evaluate|execute|f[.]|fdrop|fdup|fill|find|forth|fover|free|frot|fswap|here|hex|hold|key|key[?]|move|ms|nip|only|order|over|pad|page|parse|parse-name|pick|previous|quit|r>|r@|rdrop|refill|resize|roll|rot|s>d|sign|source|space|spaces|state|swap|tuck|type|u[.]|u[.]r|unused|word|words)$"))

; The words that calculate, compare, or read and write memory.
((word) @operator
  (#match? @operator
    "^(?i)(!|[*]|[*]/|[*]/mod|[+]|[+]!|-|/|/mod|0<|0<=|0<>|0=|0>|0>=|1[+]|1-|2!|2[*]|2[+]|2-|2/|2@|<|<=|<>|=|>|>=|@|abs|and|arshift|c!|c@|d[+]|d-|d<|d=|f!|f[*]|f[+]|f-|f/|f<|f=|f>|f@|fnegate|invert|l!|l@|lshift|m[*]|max|min|mod|negate|or|rshift|u<|u>|um[*]|um/mod|w!|w@|within|xor)$"))

(compiler) @keyword

((compiler) @keyword.function
  (#match? @keyword.function "^(?i)(;|:noname|does>|end-code|;code)$"))

(directive) @keyword.directive

(conditional) @keyword.conditional

(repeat) @keyword.repeat

(exception) @keyword.exception

(return) @keyword.return

(locals) @variable.parameter

(parsing) @keyword

; The word that defines another word, and the name of the new word.
(definition
  (colon) @keyword.function
  name: (word) @function)

(definition
  (defining) @keyword.type
  name: (word) @variable)

(definition
  (defining) @keyword.type
  name: (word) @constant
  (#match? @keyword.type "(?i)constant$"))

(synonym
  (defining) @keyword.function
  name: (word) @function
  old: (word) @function.call)

; The word after ' or postpone, as in ['] dup.
(reference
  name: (word) @function.call)

; The value that a word stores in, as in 5 to x.
(reference
  (parsing) @keyword
  name: (word) @variable
  (#match? @keyword "^(?i)[+]?to$"))

(import
  (parsing) @keyword.import
  path: (word) @string.special.path)

(character) @character

(character
  (parsing) @keyword
  (text) @character)

; A string. The word that parses it has its own color.
(string
  (parsing) @function.builtin)

(string
  (text) @string)
