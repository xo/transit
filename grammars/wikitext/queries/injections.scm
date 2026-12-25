; The injections of the Wikitext grammar. xo wrote this file (D145).
;
; The content of a syntaxhighlight tag is in the language that its attribute
; lang names, such as python in <syntaxhighlight lang="python">.
(syntaxhighlight_element
  (language_attribute
    (language) @injection.language)
  (content) @injection.content)

; The content of a math tag is in the language tex.
(math_element
  (content) @injection.content
  (#set! injection.language "tex"))

; The content of a templatedata tag is JSON.
(json_element
  (content) @injection.content
  (#set! injection.language "jsonlite"))
