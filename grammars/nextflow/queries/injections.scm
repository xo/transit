; The injections of the small Nextflow grammar. xo wrote this file (D145).
;
; The script of a process is a string in three quotes in its body, or in a
; block of its body, as in if (x) { """...""" }. A #! line names the
; language of the script, such as Python. With no such line it is a shell
; script. The injection leaves out the interpolations and the escape
; sequences.

(process_body
  (element
    [
      (multiline_string) @injection.content
      (closure
        (element
          (multiline_string) @injection.content))
    ])
  (#not-match? @injection.content
    "^.{3}\\s*#!.*(python|Rscript|perl|julia|ruby|node|groovy)")
  (#set! injection.language "shell"))

(process_body
  (element
    [
      (multiline_string) @injection.content
      (closure
        (element
          (multiline_string) @injection.content))
    ])
  (#match? @injection.content "^.{3}\\s*#!.*python")
  (#set! injection.language "pythonlite"))

(process_body
  (element
    [
      (multiline_string) @injection.content
      (closure
        (element
          (multiline_string) @injection.content))
    ])
  (#match? @injection.content "^.{3}\\s*#!.*Rscript")
  (#set! injection.language "r"))

; A script on one line, as in script: "echo $x".
((section_string) @injection.content
  (#set! injection.language "shell"))
