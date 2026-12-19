; The highlights of the small Gherkin grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; A node keyword holds an anonymous node with the text of the keyword, so a
; pattern such as (keyword "Given") finds one keyword. When two patterns
; capture one node, the last one counts, so a pattern for a place comes after
; the pattern for the node.

(comment) @comment

; The comment that sets the language of a file, as in # language: fr.
((comment) @keyword.directive
  (#match? @keyword.directive "^#[ \t]*language[ \t]*:"))

(tag) @attribute

(keyword) @keyword

(step
  (keyword) @keyword.function)

(title) @markup.heading

(header
  (keyword
    [
      "Feature:"
      "Business Need:"
      "Ability:"
    ])
  (title) @markup.heading.1)

(header
  (keyword
    [
      "Rule:"
      "Background:"
      "Example:"
      "Scenario:"
      "Scenario Outline:"
      "Scenario Template:"
    ])
  (title) @markup.heading.2)

(string) @string

(number) @number

(placeholder) @variable.parameter

"|" @punctuation.delimiter

(cell) @string.special

((cell) @number
  (#match? @number "^-?[0-9]+(\\.[0-9]+)?$"))

(doc_string
  (delimiter) @punctuation.delimiter)

(media_type) @label

(content) @markup.raw.block
