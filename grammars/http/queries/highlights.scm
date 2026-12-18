; The highlights of the small HTTP grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.

(comment) @comment

(separator) @punctuation.special

(method) @function.method

[
  (target)
  (query)
] @string.special.url

(version) @constant

(status_code) @number

(reason) @string

(header_name) @property

":" @punctuation.delimiter

(header_value) @string

(variable_declaration
  "@" @punctuation.special
  (variable_name) @variable)

(variable_declaration
  "=" @operator)

(variable_declaration
  (value) @string)

(variable
  [
    "{{"
    "}}"
  ] @punctuation.special)

(variable
  (variable_name) @variable)
