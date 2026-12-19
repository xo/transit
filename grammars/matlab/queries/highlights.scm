; The highlights of the small MATLAB grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of a
; statement from the order of the items. A node keyword holds an anonymous
; node with the name of the keyword, so a pattern such as
; (keyword "function") finds one keyword. When two patterns capture one
; node, the last one counts, so a pattern for a place comes after the
; pattern for the node.

(comment) @comment

(string) @string

(number) @number

(boolean) @boolean

(operator) @operator

(postfix
  "'" @operator)

"@" @operator

[
  ","
  ";"
  "."
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(identifier) @variable

((identifier) @constant.builtin
  (#any-of? @constant.builtin "pi" "Inf" "inf" "NaN" "nan" "eps" "NA"))

((identifier) @variable.builtin
  (#any-of? @variable.builtin "nargin" "nargout" "varargin" "varargout" "ans"))

(keyword) @keyword

(keyword
  [
    "function"
    "endfunction"
  ]) @keyword.function

(keyword
  "return") @keyword.return

(keyword
  [
    "if"
    "elseif"
    "else"
    "endif"
    "switch"
    "case"
    "otherwise"
    "endswitch"
  ]) @keyword.conditional

(keyword
  [
    "for"
    "parfor"
    "while"
    "do"
    "until"
    "break"
    "continue"
    "endfor"
    "endparfor"
    "endwhile"
  ]) @keyword.repeat

(keyword
  [
    "try"
    "catch"
    "end_try_catch"
    "unwind_protect"
    "unwind_protect_cleanup"
    "end_unwind_protect"
  ]) @keyword.exception

(keyword
  [
    "classdef"
    "endclassdef"
  ]) @keyword.type

(keyword
  [
    "global"
    "persistent"
  ]) @keyword.modifier

(field
  (identifier) @variable.member)

(call
  name: (identifier) @function.call)

(field
  (call
    name: (identifier) @function.method.call))

(function_handle
  (identifier) @function)

(function_handle
  (list
    (element
      .
      (identifier) @variable.parameter)))

; The functions that most programs call.
((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "abs" "all" "any" "arrayfun" "assert" "cat" "ceil" "cell" "cellfun"
    "class" "cos" "disp" "error" "exist" "exp" "eye" "fieldnames" "figure"
    "find" "floor" "fprintf" "isa" "isempty" "isfield" "length" "linspace"
    "load" "log" "max" "mean" "min" "mod" "num2str" "numel" "ones" "plot"
    "rand" "randn" "regexp" "repmat" "reshape" "round" "save" "sin" "size"
    "sort" "sprintf" "sqrt" "std" "str2double" "strcat" "strrep" "strsplit"
    "struct" "sum" "tan" "warning" "zeros"))

; The name of a function, as in function f(x), function y = f(x) or
; function [a, b] = f(x). An output before = is a variable.
((keyword
  "function")
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

((keyword
  "function")
  .
  [
    (identifier)
    (matrix)
  ]
  .
  (operator)
  .
  [
    (call
      name: (identifier) @function)
    (identifier) @function
  ])

((keyword
  "function")
  .
  (identifier) @variable
  .
  (operator))

; The parameters of a function.
((keyword
  "function")
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

((keyword
  "function")
  .
  [
    (identifier)
    (matrix)
  ]
  .
  (operator)
  .
  (call
    (element
      .
      (identifier) @variable.parameter)))

; The name of a class, and the classes that it derives from.
((keyword
  "classdef")
  .
  (identifier) @type)

((keyword
  "classdef")
  .
  (identifier)
  .
  (operator)
  .
  (identifier) @type)
