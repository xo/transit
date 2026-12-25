; The injections of the Typst grammar. xo wrote this file (D145).
;
; The content of a raw block is in the language after its first backticks,
; such as rust in ```rust.
(raw_block
  (language) @injection.language
  (raw_content) @injection.content)
