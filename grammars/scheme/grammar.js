/**
 * @file A small grammar of Scheme and Racket
 * @license MIT
 */

// xo writes this grammar from the reports R7RS and R6RS of Scheme and from
// the reference of the reader of Racket, for the code blocks of Markdown
// (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// the forms of the reader: lists, vectors, symbols, literals and the
// abbreviations of quote. It does not read the form of a special form, such
// as define or let. One grammar reads Scheme and Racket, because Racket reads
// the forms of Scheme and adds a few of its own, such as #:keyword and
// #hash(...).
//
// Scheme has no reserved words, but the grammar reads each special form and
// each common macro, such as define or let*, as a node special_form. It
// holds an anonymous node with the name of the form, so that a pattern of a
// query such as (special_form "define") finds one form. A longer symbol, such
// as define-foo, stays a symbol, because the longest token wins.
//
// A comma is unquote, not white space. An abbreviation, such as ' or ,@, is
// a node that holds the form after it. #; holds the form that it discards.
//
// The grammar needs no external scanner. A block comment #| ... |# does not
// nest, and it ends at the first |#.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The characters that end a symbol or a number.
const DELIMITERS = '\\s()\\[\\]{}"\';`,|';

// The first character of a symbol. A symbol starts with no digit and no #.
const SYMBOL_HEAD = `[^${DELIMITERS}#0-9]`;

// A character of a symbol after the first.
const SYMBOL_BODY = `[^${DELIMITERS}]`;

// The special forms and the common macros of Scheme and Racket that the
// highlight query colors as keywords.
const SPECIAL_FORMS = [
  'and', 'begin', 'case', 'case-lambda', 'cond', 'define', 'define-library',
  'define-record-type', 'define-struct', 'define-syntax',
  'define-syntax-rule', 'define-values', 'define/contract', 'delay',
  'delay-force', 'do', 'else', 'export', 'for', 'for*', 'for*/list',
  'for/and', 'for/fold', 'for/hash', 'for/list', 'for/or', 'for/sum',
  'for/vector', 'guard', 'if', 'import', 'include', 'lambda', 'let', 'let*',
  'let*-values', 'let-syntax', 'let-values', 'letrec', 'letrec*',
  'letrec-syntax', 'library', 'match', 'module', 'module+', 'or',
  'parameterize', 'provide', 'quasiquote', 'quote', 'require', 'set!',
  'struct', 'syntax-case', 'syntax-rules', 'unless', 'unquote', 'when',
  'with-handlers', 'λ',
];

module.exports = grammar({
  name: 'scheme',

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
      $.regex,
      $.boolean,
      $.list,
      $.vector,
      $.quote,
      $.quasiquote,
      $.unquote,
      $.syntax,
      $.datum_comment,
      $.directive,
    ),

    // A list in parentheses, brackets or braces. Racket and R6RS read the
    // three in the same way.
    list: $ => choice(
      seq('(', repeat($._form), ')'),
      seq('[', repeat($._form), ']'),
      seq('{', repeat($._form), '}'),
    ),

    // A vector, a bytevector, a hash table of Racket or a prefab structure
    // of Racket, as in #(1 2), #u8(1 2), #hash((a . 1)) or #s(point 1 2).
    vector: $ => seq(
      alias(/#(u8|vu8|fx|fl|hash|hasheq|hasheqv|hashalw|s)?\(/, '#('),
      repeat($._form),
      ')',
    ),

    // 'datum, the quote of a datum.
    quote: $ => seq('\'', $._form),

    // `datum, the quasiquote of a datum.
    quasiquote: $ => seq('`', $._form),

    // ,datum or ,@datum, in a quasiquote.
    unquote: $ => seq(choice(',', ',@'), $._form),

    // The abbreviations of syntax objects: #' #` #, and #,@.
    syntax: $ => seq(choice('#\'', '#`', '#,', '#,@'), $._form),

    // #; and the form that it discards.
    datum_comment: $ => seq('#;', $._form),

    // A line #lang of Racket, as in #lang racket/base, or a line #!, as in
    // #!r6rs or #!/usr/bin/env racket.
    directive: _ => token(/#(lang[ \t]|!)[^\n]*/),

    special_form: _ => choice(...SPECIAL_FORMS),

    boolean: _ => token(choice('#t', '#f', '#true', '#false')),

    // A decimal number, a fraction, a complex number, a number with a
    // prefix such as #x or #e, and +inf.0, -inf.0 and +nan.0.
    number: _ => token(prec(1, choice(
      /[+-]?([0-9]+(\.[0-9]*)?|\.[0-9]+)([eE][+-]?[0-9]+)?(\/[0-9]+)?([+-]([0-9]+(\.[0-9]*)?)?i)?/,
      /#[xXbBoOdDeEiI][^\s()\[\]{}"';`,|]*/,
      /[+-](inf|nan)\.[0-9]+/,
    ))),

    // A keyword of Racket, as in #:key.
    keyword: _ => token(seq('#:', new RegExp(`${SYMBOL_BODY}*`))),

    // A string, or a byte string of Racket, as in #"abc".
    string: $ => seq(
      choice('"', '#"'),
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9a-fA-F]+;/,
      /\\u[0-9a-fA-F]{1,4}/,
      /\\[0-7]{1,3}/,
      /\\[ \t]*\n[ \t]*/,
      /\\[^x0-7]/,
    ))),

    // A regular expression of Racket, as in #rx"a+" or #px"\\d+". A
    // backslash keeps the character after it.
    regex: _ => token(seq(/#(rx|px)#?"/, /([^"\\]|\\[\s\S])*/, '"')),

    // A character, as in #\a, #\space or #\x41.
    character: _ => token(seq('#\\', choice(
      /x[0-9a-fA-F]+/,
      /[a-zA-Z]+/,
      /[^\s]/,
    ))),

    // A symbol, or a symbol in bars, as in |two words|. A word such as
    // define matches this rule too. The word is a string in its own rule,
    // and a string wins over a pattern of the same length.
    symbol: _ => token(choice(
      seq(new RegExp(SYMBOL_HEAD), new RegExp(`${SYMBOL_BODY}*`)),
      /\|[^|]*\|/,
    )),

    // A comment is ; to the end of the line, or a block #| ... |#.
    comment: _ => token(choice(
      /;[^\n]*/,
      seq('#|', /[^|]*\|+([^|#][^|]*\|+)*/, '#'),
    )),
  },
});
