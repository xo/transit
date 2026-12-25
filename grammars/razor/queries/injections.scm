; The injections of the small Razor grammar. xo wrote this file (D145).
;
; The text between the forms of Razor is HTML, and so are the tags and the
; text of an element in code. It goes to the grammar htmllite as one
; document.

((text) @injection.content
  (#set! injection.language "htmllite")
  (#set! injection.combined))

; The value of an attribute of Blazor, such as @onclick="() => Go(1)", is
; C#. The grammar razor reads the other C# itself, because it must find the
; elements in the code.
((attribute_code) @injection.content
  (#set! injection.language "csharp"))
