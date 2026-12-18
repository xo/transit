; The highlights of the diff grammar. xo wrote this file (D145). It uses only
; the capture names of styles/captures.txt.
;
; When two patterns capture one node, the last one counts, so a pattern for
; a part of a line comes after the pattern for the line.

(comment) @comment

(addition) @diff.plus

(deletion) @diff.minus

(old_file) @diff.minus

(new_file) @diff.plus

(no_newline) @comment

[
  (command)
  (index)
  (mode)
  (similarity)
  (rename)
  (copy)
  (binary)
] @keyword

(option) @variable.parameter

(argument) @string.special.path

(commit) @constant

(file_mode) @number

(score) @number

(rename
  (filename) @string.special.path)

(copy
  (filename) @string.special.path)

(hunk_header) @punctuation.special

(range) @number

(section) @function
