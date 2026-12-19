/**
 * @file A small grammar of Emacs Lisp
 * @license MIT
 */

// xo writes this grammar from the chapter "Lisp Data Types" of the reference
// manual of Emacs Lisp, for the code blocks of Markdown (D145). It copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// the forms of the reader: lists, vectors, symbols, literals and the reader
// macros. It does not read the form of a special form or of a macro, such as
// defun or let.
//
// Emacs Lisp has no reserved words, but the grammar reads each special form
// and each common macro, such as defun or let*, as a node special_form. It
// holds an anonymous node with the name of the form, so that a pattern of a
// query such as (special_form "defun") finds one form. A longer symbol, such
// as defun-foo, stays a symbol, because the longest token wins.
//
// A reader macro that takes a form, such as ' or #', is a node that holds the
// form.
//
// The grammar needs no external scanner. A character, as in ?a or ?\C-x, is
// one token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The characters that end a symbol or a number.
const DELIMITERS = '\\s()\\[\\]"\';`,';

// The first character of a symbol. A symbol starts with no digit, no #, no ?
// and no :. A backslash keeps the character after it.
const SYMBOL_HEAD = `([^${DELIMITERS}\\\\#?:0-9]|\\\\.)`;

// A character of a symbol after the first.
const SYMBOL_BODY = `([^${DELIMITERS}\\\\]|\\\\.)`;

// The special forms and the common macros of Emacs Lisp that the highlight
// query colors as keywords.
const SPECIAL_FORMS = [
  'and', 'catch', 'cl-case', 'cl-defmacro', 'cl-defmethod', 'cl-defstruct',
  'cl-defun', 'cl-flet', 'cl-labels', 'cl-loop', 'cond', 'condition-case',
  'declare', 'declare-function', 'defalias', 'defclass', 'defconst',
  'defcustom', 'defface', 'defgroup', 'define-derived-mode',
  'define-globalized-minor-mode', 'define-minor-mode', 'defmacro',
  'defsubst', 'defun', 'defvar', 'defvar-local', 'dolist', 'dotimes',
  'eval-and-compile', 'eval-when-compile', 'function', 'if', 'if-let',
  'if-let*', 'ignore-errors', 'interactive', 'lambda', 'let', 'let*', 'or',
  'pcase', 'pcase-let', 'prog1', 'prog2', 'progn', 'provide', 'quote',
  'require', 'save-current-buffer', 'save-excursion', 'save-restriction',
  'setq', 'setq-default', 'setq-local', 'throw', 'unless', 'unwind-protect',
  'use-package', 'when', 'when-let', 'when-let*', 'while',
  'with-current-buffer', 'with-eval-after-load', 'with-temp-buffer',
];

module.exports = grammar({
  name: 'elisp',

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
      $.nil,
      $.t,
      $.list,
      $.vector,
      $.quote,
      $.quasiquote,
      $.unquote,
      $.function,
      $.label,
    ),

    list: $ => seq('(', repeat($._form), ')'),

    // A vector, as in [1 2], or a record, a hash table, a char table or a
    // byte code, as in #s(hash-table data (a 1)).
    vector: $ => choice(
      seq('[', repeat($._form), ']'),
      seq('#s(', repeat($._form), ')'),
      seq(choice('#[', '#^['), repeat($._form), ']'),
    ),

    // 'form, the quote of a form.
    quote: $ => seq('\'', $._form),

    // `form, the backquote of a form.
    quasiquote: $ => seq('`', $._form),

    // ,form or ,@form, in a backquote.
    unquote: $ => seq(choice(',', ',@'), $._form),

    // #'name, the function of a name.
    function: $ => seq('#\'', $._form),

    // A label of a form, as in #1= or #1#.
    label: _ => /#[0-9]+[=#]/,

    special_form: _ => choice(...SPECIAL_FORMS),

    nil: _ => 'nil',

    t: _ => 't',

    // An integer or a float, as in 1, -2, 1.5, 1e10 or 1.0e+INF, and an
    // integer in a radix, as in #xFF, #b101 or #36rZ.
    number: _ => token(prec(1, choice(
      /[+-]?[0-9]+\.?/,
      /[+-]?([0-9]+\.[0-9]*|\.[0-9]+)([eE]([+-]?[0-9]+|\+INF|\+NaN))?/,
      /[+-]?[0-9]+[eE]([+-]?[0-9]+|\+INF|\+NaN)/,
      /#([xXbBoO]|[0-9]+[rR])[+-]?[0-9a-zA-Z]+/,
    ))),

    // A keyword, as in :name.
    keyword: _ => token(seq(':', new RegExp(`${SYMBOL_BODY}*`))),

    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9a-fA-F]+/,
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{8}/,
      /\\N\{[^}]*\}/,
      /\\[0-7]{1,3}/,
      /\\[CMSHAs]-./,
      /\\\^./,
      /\\[\s\S]/,
    ))),

    // A character, as in ?a, ?\n, ?\C-x, ?\M-\C-a or ?\x41.
    character: _ => token(seq('?', choice(
      /\\x[0-9a-fA-F]+/,
      /\\u[0-9a-fA-F]{4}/,
      /\\N\{[^}]*\}/,
      /\\[0-7]{1,3}/,
      /(\\[CMSHAs]-|\\\^)+(\\.|[^\\\s])/,
      /\\[\s\S]/,
      /[^\\\s]/,
    ))),

    // A symbol, as in foo, my-mode-map or \,. A word such as defun matches
    // this rule too. The word is a string in its own rule, and a string
    // wins over a pattern of the same length.
    symbol: _ => token(choice(
      seq(new RegExp(SYMBOL_HEAD), new RegExp(`${SYMBOL_BODY}*`)),
      prec(2, /1[+-]/),
    )),

    // A comment is ; to the end of the line.
    comment: _ => token(/;[^\n]*/),
  },
});
