/**
 * @file A small grammar of Meson
 * @license MIT
 */

// xo writes this grammar from the manual of the Meson build system, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It does
// not read the form of each statement. A file is a list of items: keywords,
// names, attributes, calls, literals, operators and groups in parentheses,
// brackets or braces. A line break is white space, and the grammar does not
// match an if with its endif. The highlight query finds the parts of a call
// from the order of the items, such as the name before a colon.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "foreach". The token identifier is the word
// of the grammar. true and false are nodes of their own.
//
// A call is a name with ( after it. A space can come between them, as in
// executable ('a', 'a.c'). A group holds its items in nodes element, one for
// each part between two commas, so that an anchor of a query can find the
// first item of a part.
//
// The signs of an assignment, = and +=, are anonymous nodes.
//
// The grammar needs no external scanner. A string has a rule for one quote
// and a rule for three quotes. A placeholder such as @0@ or @INPUT@ is a
// node in each kind of string, because many functions replace them.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'and', 'break', 'continue', 'elif', 'else', 'endforeach', 'endif',
  'endtestcase', 'foreach', 'if', 'in', 'not', 'or', 'testcase',
];

/**
 * Returns the elements of a group, with a comma between two of them. An
 * element can be empty.
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(optional($.element), repeat(seq(',', optional($.element))));
}

module.exports = grammar({
  name: 'meson',

  extras: $ => [
    /\s/,
    /\\\r?\n/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.attribute,
      $.call,
      $.string,
      $.number,
      $.true,
      $.false,
      $.operator,
      '=',
      '+=',
      '?',
      ':',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses.
    list: $ => seq('(', elements($), ')'),

    // An array or an index in brackets.
    array: $ => seq('[', elements($), ']'),

    // A dictionary in braces.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The part after a dot: a method, as in a.get('b').
    attribute: $ => seq('.', choice($.identifier, $.call)),

    call: $ => prec(1, seq(
      field('name', $.identifier),
      '(',
      elements($),
      ')',
    )),

    // The content has a precedence above the comment, so that # in a string
    // is not a comment. A string in three quotes has no escape sequence.
    string: $ => choice(
      seq(
        token(choice('\'', 'f\'')),
        repeat(choice(
          token.immediate(prec(1, /[^'\\@\n]+/)),
          token.immediate(prec(1, '@')),
          $.placeholder,
          $.escape_sequence,
          token.immediate(/\\\n?/),
        )),
        token.immediate('\''),
      ),
      seq(
        token(choice('\'\'\'', 'f\'\'\'')),
        repeat(choice(
          token.immediate(prec(1, /[^'@]+/)),
          token.immediate(prec(1, '@')),
          token.immediate(/'/),
          $.placeholder,
        )),
        token.immediate('\'\'\''),
      ),
    ),

    placeholder: _ => token.immediate(prec(1, /@[A-Za-z0-9_]+@/)),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[\\'abfnrtv]/,
      /\\[0-7]{1,3}/,
      /\\x[0-9a-fA-F]{2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{8}/,
      /\\N\{[^}'\n]*\}/,
    ))),

    // An integer in base 10, 16, 8 or 2.
    number: _ => token(choice(
      /[0-9]+/,
      /0[xX][0-9a-fA-F]+/,
      /0[oO][0-7]+/,
      /0[bB][01]+/,
    )),

    true: _ => 'true',

    false: _ => 'false',

    // The sign ... is not an operator of Meson, but a document uses it for the
    // code that it leaves out.
    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '==', '!=', '<', '<=', '>', '>=',
      '...',
    )),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    comment: _ => /#[^\n]*/,
  },
});
