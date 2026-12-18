/**
 * @file A small grammar of Clojure
 * @license MIT
 */

// xo writes this grammar from the reader reference of Clojure, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// the forms of the reader: lists, vectors, maps, sets, symbols, keywords,
// literals and the reader macros. It does not read the form of a special form
// or of a macro, such as def or let.
//
// Clojure has no reserved words, but the grammar reads each special form and
// each common macro of clojure.core, such as defn or when-let, as a node
// special_form. It holds an anonymous node with the name of the form, so that
// a pattern of a query such as (special_form "defn") finds one form, and the
// name after it. A longer symbol, such as define, stays a symbol, because the
// longest token wins.
//
// A comma is white space, as in Clojure. A reader macro that takes a form,
// such as ' or @, is a node that holds the form. A metadata ^ holds its own
// form, and the form that it applies to comes after it, so that the forms of
// a list stay in order. #_ holds the form that it discards.
//
// The grammar needs no external scanner. A string holds a node
// escape_sequence for each escape, and a regular expression #"..." is one
// token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The characters that end a symbol, a keyword or a number.
const DELIMITERS = '\\s,()\\[\\]{}"`;@^\\\\~';

// The first character of a symbol. A symbol starts with no digit, no ', no
// # and no :.
const SYMBOL_HEAD = `[^${DELIMITERS}'#:0-9]`;

// A character of a symbol after the first.
const SYMBOL_BODY = `[^${DELIMITERS}]`;

// The special forms and the common macros of clojure.core that the highlight
// query colors as keywords.
const SPECIAL_FORMS = [
  '.', '..', '->', '->>', 'as->', 'binding', 'case', 'catch', 'comment',
  'cond', 'cond->', 'cond->>', 'condp', 'declare', 'def', 'definterface',
  'defmacro', 'defmethod', 'defmulti', 'defn', 'defn-', 'defonce',
  'defprotocol', 'defrecord', 'defstruct', 'deftype', 'delay', 'do', 'doseq',
  'dotimes', 'doto', 'extend-protocol', 'extend-type', 'finally', 'fn', 'fn*',
  'for', 'if', 'if-let', 'if-not', 'if-some', 'import', 'in-ns', 'lazy-seq',
  'let', 'letfn', 'locking', 'loop', 'monitor-enter', 'monitor-exit', 'new',
  'ns', 'proxy', 'quote', 'recur', 'refer', 'reify', 'require', 'set!',
  'some->', 'some->>', 'throw', 'try', 'use', 'var', 'when', 'when-first',
  'when-let', 'when-not', 'when-some', 'while',
];

/**
 * Returns a rule for a reader macro: the token prefix and the form after it.
 *
 * @param {GrammarSymbols<string>} $
 * @param {RuleOrLiteral} prefix
 */
function macro($, prefix) {
  return seq(prefix, $._form);
}

module.exports = grammar({
  name: 'clojure',

  extras: $ => [
    /[\s,]/,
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
      $.nil,
      $.boolean,
      $.list,
      $.vector,
      $.map,
      $.set,
      $.anonymous_function,
      $.reader_conditional,
      $.tagged_literal,
      $.quote,
      $.syntax_quote,
      $.unquote,
      $.unquote_splicing,
      $.deref,
      $.var_quote,
      $.metadata,
      $.discard,
    ),

    list: $ => seq('(', repeat($._form), ')'),

    vector: $ => seq('[', repeat($._form), ']'),

    // A map, or a map with a namespace, as in #:user{:name "a"} or
    // #::{:a 1}.
    map: $ => seq(
      choice('{', alias(/#::?[^\s,()\[\]{}"`;@^\\~]*\{/, '#:{')),
      repeat($._form),
      '}',
    ),

    set: $ => seq('#{', repeat($._form), '}'),

    // A function literal, as in #(+ % 1).
    anonymous_function: $ => seq('#(', repeat($._form), ')'),

    // #?(:clj a :cljs b) or #?@(:clj [a b]).
    reader_conditional: $ => seq(
      choice('#?(', '#?@('),
      repeat($._form),
      ')',
    ),

    // A tag and the form after it, as in #inst "2024-01-01".
    tagged_literal: $ => seq(
      field('tag', alias(token(seq('#', new RegExp(`[A-Za-z]${SYMBOL_BODY}*`))), $.tag)),
      $._form,
    ),

    quote: $ => macro($, '\''),

    syntax_quote: $ => macro($, '`'),

    unquote: $ => macro($, '~'),

    unquote_splicing: $ => macro($, '~@'),

    deref: $ => macro($, '@'),

    // #'name, the var of a name.
    var_quote: $ => macro($, '#\''),

    // ^ or #^ and the metadata, such as ^:private or ^String.
    metadata: $ => seq(choice('^', '#^'), $._form),

    // #_ and the form that it discards.
    discard: $ => seq('#_', $._form),

    special_form: _ => choice(...SPECIAL_FORMS),

    nil: _ => 'nil',

    boolean: _ => choice('true', 'false'),

    // An integer, a ratio, a decimal, a number in a radix such as 2r101, a
    // big number such as 1N or 1.5M, and ##Inf, ##-Inf and ##NaN.
    number: _ => token(prec(1, choice(
      /[+-]?[0-9]([0-9A-Za-z.]|[eE][+-])*(\/[0-9]+)?/,
      /##(Inf|-Inf|NaN)/,
    ))),

    // A keyword, as in :name, :user/name or ::name.
    keyword: _ => token(seq(/::?/, new RegExp(`${SYMBOL_BODY}*`))),

    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\u[0-9a-fA-F]{4}/,
      /\\[0-7]{1,3}/,
      /\\[^u0-7]/,
    ))),

    // A regular expression, as in #"[a-z]+". A backslash keeps the
    // character after it.
    regex: _ => token(seq('#"', /([^"\\]|\\[\s\S])*/, '"')),

    // A character, as in \a, \newline or \u0041.
    character: _ => token(seq('\\', choice(
      /u[0-9a-fA-F]{4}/,
      /o[0-7]{1,3}/,
      /[a-z]+/,
      /[^\s]/,
      /\s/,
    ))),

    // A word such as nil or defn matches this rule too. The word is a string
    // in its own rule, and a string wins over a pattern of the same length.
    symbol: _ => token(seq(new RegExp(SYMBOL_HEAD), new RegExp(`${SYMBOL_BODY}*`))),

    // A comment is ; to the end of the line, or a #! line.
    comment: _ => token(choice(/;[^\n]*/, /#![^\n]*/)),
  },
});
