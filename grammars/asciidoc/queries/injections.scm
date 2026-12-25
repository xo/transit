; The injections of the AsciiDoc grammar. xo wrote this file (D145).
;
; The content of a source block is in the language that its attributes name,
; such as ruby in [source,ruby].
(source_block
  (source_attributes
    (language) @injection.language)
  [
    (content) @injection.content
    (listing_block
      (content) @injection.content)
    (literal_block
      (content) @injection.content)
  ])

; The content of a fenced code block is in the language after the fence.
(fenced_code_block
  (language) @injection.language
  (content) @injection.content)

; The content of a passthrough block is HTML.
(passthrough_block
  (content) @injection.content
  (#set! injection.language "htmllite"))
