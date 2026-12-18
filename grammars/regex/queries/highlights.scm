; The highlights of the small grammar of regular expressions. xo wrote this
; file (D145). It uses only the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so a pattern for
; a place comes after the pattern for the node.

(comment) @comment

(pattern_character) @string.regexp

[
  (any_character)
  (character_class_escape)
  (unicode_property)
  (posix_class)
] @character.special

(escape_sequence) @string.escape

[
  (anchor)
  (assertion)
] @punctuation.special

(backreference) @label

(group_name) @label

(flags) @keyword.modifier

[
  (quantifier)
  (alternation)
] @operator

(character_class
  "^" @operator)

(class_range
  "-" @operator)

[
  "("
  "(?:"
  "(?="
  "(?!"
  "(?<="
  "(?<!"
  "(?>"
  "(?|"
  "(?<"
  "(?P<"
  "(?'"
  "(?"
  ")"
  "["
  "]"
] @punctuation.bracket

(group
  [
    ">"
    "'"
  ] @punctuation.bracket)

(flags_group
  ":" @punctuation.delimiter)
