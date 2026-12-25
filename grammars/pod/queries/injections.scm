; The injections of the Pod grammar. xo wrote this file (D145).
;
; The code after =cut is Perl.
(cut_block
  (content) @injection.content
  (#set! injection.language "perl"))

; The content of a block or of a paragraph in another format is in the
; language of the format, such as html in =begin html.
(format_block
  (language) @injection.language
  (content) @injection.content)
