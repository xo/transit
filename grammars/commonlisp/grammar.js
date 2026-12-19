/**
 * @file A small grammar of Common Lisp
 * @license MIT
 */

// xo writes this grammar from the syntax of the Common Lisp HyperSpec, for
// the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// the forms of the reader: lists, vectors, symbols, literals and the reader
// macros. It does not read the form of a special form or of a macro, such as
// defun or loop.
//
// Common Lisp has no reserved words, but the grammar reads each special
// operator and each common macro, such as defun or let*, as a node
// special_form. It holds an anonymous node with the name of the form, so that
// a pattern of a query such as (special_form "defun") finds one form. A
// longer symbol, such as defun-foo, stays a symbol, because the longest token
// wins. The reader of Common Lisp turns a symbol to upper case, so the
// grammar reads the forms in lower case and in upper case.
//
// A reader macro that takes a form, such as ' or #', is a node that holds the
// form. A feature expression #+ or #- holds its feature, and the form that it
// applies to comes after it.
//
// The grammar needs no external scanner. A block comment #| ... |# does not
// nest, and it ends at the first |#.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The characters that end a symbol or a number.
const DELIMITERS = '\\s()"\';`,|';

// The first character of a symbol. A symbol starts with no digit, no # and
// no :.
const SYMBOL_HEAD = `[^${DELIMITERS}#:0-9]`;

// A character of a symbol after the first.
const SYMBOL_BODY = `[^${DELIMITERS}]`;

// The special operators and the common macros of Common Lisp that the
// highlight query colors as keywords.
const SPECIAL_FORMS = [
  'and', 'assert', 'block', 'case', 'catch', 'ccase', 'check-type', 'cond',
  'ctypecase', 'declaim', 'declare', 'defclass', 'defconstant', 'defgeneric',
  'define-condition', 'define-modify-macro', 'define-symbol-macro',
  'defmacro', 'defmethod', 'defpackage', 'defparameter', 'defsetf',
  'defstruct', 'deftype', 'defun', 'defvar', 'destructuring-bind', 'do',
  'do*', 'dolist', 'dotimes', 'ecase', 'etypecase', 'eval-when', 'flet',
  'function', 'go', 'handler-bind', 'handler-case', 'if', 'ignore-errors',
  'in-package', 'labels', 'lambda', 'let', 'let*', 'locally', 'loop',
  'macrolet', 'multiple-value-bind', 'multiple-value-call',
  'multiple-value-prog1', 'or', 'prog1', 'prog2', 'progn', 'progv', 'psetf',
  'psetq', 'quote', 'restart-case', 'return', 'return-from', 'setf', 'setq',
  'symbol-macrolet', 'tagbody', 'the', 'throw', 'typecase', 'unless',
  'unwind-protect', 'when', 'with-open-file', 'with-output-to-string',
  'with-slots',
];

module.exports = grammar({
  name: 'commonlisp',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  rules: {
    source: $ => repeat($._form),

    _form: $ => choice(
      $.special_form,
      $.symbol,
      $.keyword,
      $.number,
      $.string,
      $.character,
      $.pathname,
      $.bit_vector,
      $.nil,
      $.t,
      $.list,
      $.vector,
      $.quote,
      $.quasiquote,
      $.unquote,
      $.function,
      $.read_eval,
      $.feature,
      $.label,
    ),

    list: $ => seq('(', repeat($._form), ')'),

    // A vector, an array, a structure or a complex number, as in #(1 2),
    // #2A((1 2) (3 4)), #S(point :x 1) or #C(1 2).
    vector: $ => seq(
      alias(/#([0-9]*[aA]|[sScC])?\(/, '#('),
      repeat($._form),
      ')',
    ),

    // 'form, the quote of a form.
    quote: $ => seq('\'', $._form),

    // `form, the backquote of a form.
    quasiquote: $ => seq('`', $._form),

    // ,form ,@form or ,.form, in a backquote.
    unquote: $ => seq(choice(',', ',@', ',.'), $._form),

    // #'name, the function of a name.
    function: $ => seq('#\'', $._form),

    // #.form, which the reader evaluates.
    read_eval: $ => seq('#.', $._form),

    // A feature expression and its feature, as in #+sbcl or #-(or a b).
    feature: $ => seq(choice('#+', '#-'), $._form),

    // A label of a form, as in #1= or #1#.
    label: _ => /#[0-9]+[=#]/,

    special_form: _ => choice(
      ...SPECIAL_FORMS,
      ...SPECIAL_FORMS.map(s => alias(s.toUpperCase(), s)),
    ),

    nil: _ => choice('nil', 'NIL'),

    t: _ => choice('t', 'T'),

    // An integer, a ratio or a float, as in 1, -2/3, 1.5d0 or 1e10, and an
    // integer in a radix, as in #xFF, #b101 or #36rZ.
    number: _ => token(prec(1, choice(
      /[+-]?[0-9]+\.?/,
      /[+-]?[0-9]+\/[0-9]+/,
      /[+-]?([0-9]+\.[0-9]*|\.[0-9]+)([eEsSfFdDlL][+-]?[0-9]+)?/,
      /[+-]?[0-9]+[eEsSfFdDlL][+-]?[0-9]+/,
      /#([xXbBoO]|[0-9]+[rR])[+-]?[0-9a-zA-Z\/]+/,
    ))),

    // A keyword, as in :name, or an uninterned symbol, as in #:name.
    keyword: _ => token(seq(/#?:/, new RegExp(`${SYMBOL_BODY}*`))),

    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    // A backslash keeps the character after it.
    escape_sequence: _ => token.immediate(prec(1, /\\[\s\S]/)),

    // A pathname, as in #p"/tmp/a.lisp".
    pathname: _ => token(seq(/#[pP]"/, /([^"\\]|\\[\s\S])*/, '"')),

    // A bit vector, as in #*1011.
    bit_vector: _ => /#\*[01]*/,

    // A character, as in #\a, #\Space or #\(.
    character: _ => token(seq('#\\', choice(
      /[a-zA-Z][a-zA-Z0-9_-]*/,
      /[^\s]/,
    ))),

    // A symbol, with its package, as in foo, cl:car or pkg::sym, a symbol
    // in bars, as in |two words|, or the functions 1+ and 1-. A word such
    // as defun matches this rule too. The word is a string in its own rule,
    // and a string wins over a pattern of the same length.
    symbol: _ => token(choice(
      seq(new RegExp(SYMBOL_HEAD), new RegExp(`${SYMBOL_BODY}*`)),
      /\|[^|]*\|/,
      prec(2, /1[+-]/),
    )),

    // A comment is ; to the end of the line, or a block #| ... |#.
    comment: _ => token(choice(
      /;[^\n]*/,
      seq('#|', /[^|]*\|+([^|#][^|]*\|+)*/, '#'),
    )),
  },
});
