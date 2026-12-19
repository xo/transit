; The injections of the small reStructuredText grammar. xo wrote this file
; (D145).
;
; The content of the directives code-block, code and sourcecode is in the
; language that the argument of the directive names, such as python in
; .. code-block:: python.
(code_block
  (language) @injection.language
  (content) @injection.content)
