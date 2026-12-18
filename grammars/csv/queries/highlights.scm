; The highlights of the CSV grammar. xo wrote this file (D145). It uses
; only the capture names of styles/captures.txt. When two patterns capture
; one node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(escape_sequence) @string.escape

[
  ","
  "\t"
] @punctuation.delimiter

; The value of a field after the eighth column has the color of its kind.
(string) @string

(number) @number

(boolean) @boolean

; The value of a field in one of the first eight columns has the color of
; its column. Each pattern counts the fields before the field of its
; column. An empty field is a node too, so the count holds.

(row
  .
  (field
    [
      (string)
      (number)
      (boolean)
      (text)
    ] @keyword))

(row
  .
  (field)
  .
  (field
    [
      (string)
      (number)
      (boolean)
      (text)
    ] @string))

(row
  .
  (field)
  .
  (field)
  .
  (field
    [
      (string)
      (number)
      (boolean)
      (text)
    ] @function))

(row
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field
    [
      (string)
      (number)
      (boolean)
      (text)
    ] @type))

(row
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field
    [
      (string)
      (number)
      (boolean)
      (text)
    ] @constant))

(row
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field
    [
      (string)
      (number)
      (boolean)
      (text)
    ] @property))

(row
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field
    [
      (string)
      (number)
      (boolean)
      (text)
    ] @label))

(row
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field)
  .
  (field
    [
      (string)
      (number)
      (boolean)
      (text)
    ] @variable.parameter))
