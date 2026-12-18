/**
 * @file A small grammar of Nix
 * @license MIT
 */

// xo writes this grammar from the reference manual of Nix, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It does
// not read the form of each expression. A source is a list of items:
// keywords, names, attribute paths, literals, operators and groups in
// parentheses, brackets or braces. The highlight query finds the parts of an
// expression from the order of the items, such as the name before = in a
// binding, or the parameter before : in a function.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "let". The token identifier is the word of
// the grammar. true, false and null are nodes of their own. inherit is a node
// of its own, which holds the names that it inherits up to the ;.
//
// A group in braces holds its items in nodes element, one for each part
// between two commas, so that an anchor of a query can find the first item
// of a part, such as a parameter of { a, b ? 1, ... }:. The bindings of an
// attribute set, which end in ;, are all in one element.
//
// The grammar needs no external scanner. A string and an indented string ''
// hold text, escapes and a node interpolation for each ${...}. The text of a
// string has a precedence above a comment, so that # in a string is not a
// comment. A path, such as ./default.nix or <nixpkgs>, and a URI are tokens.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'assert', 'else', 'if', 'in', 'let', 'or', 'rec', 'then', 'with',
];

module.exports = grammar({
  name: 'nix',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source: $ => repeat(choice($._item, ';', ',')),

    _item: $ => choice(
      $.keyword,
      $.inherit,
      $.identifier,
      $.field,
      $.string,
      $.indented_string,
      $.interpolation,
      $.path,
      $.uri,
      $.number,
      $.true,
      $.false,
      $.null,
      $.operator,
      '=',
      ':',
      '@',
      '?',
      '...',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS),

    // inherit a b; or inherit (set) a b;.
    inherit: $ => seq(
      'inherit',
      optional($.list),
      repeat(choice($.identifier, $.string)),
      ';',
    ),

    // A group in parentheses.
    list: $ => seq('(', repeat(choice($._item, ';', ',')), ')'),

    // A list in brackets.
    array: $ => seq('[', repeat(choice($._item, ';', ',')), ']'),

    // An attribute set, or the parameters of a function, in braces.
    object: $ => seq(
      '{',
      optional($.element),
      repeat(seq(',', optional($.element))),
      '}',
    ),

    element: $ => repeat1(choice($._item, ';')),

    // An attribute after a dot, as in a.b, a."b" or a.${b}.
    field: $ => prec.right(seq(
      '.',
      optional(choice($.identifier, $.string, $.interpolation)),
    )),

    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /([^"\\$]|\$[^"\\{$])+|\$/)),
        $.escape_sequence,
        $.interpolation,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, /\\[\s\S]/)),

    // A string in '' ... '', whose escapes are ''', ''$ and ''\.
    indented_string: $ => seq(
      '\'\'',
      repeat(choice(
        token.immediate(prec(1, /([^'$]|\$[^'{$]|'[^'$])+|\$|'/)),
        alias(token.immediate(prec(1, choice('\'\'\'', '\'\'$', /''\\[\s\S]/))), $.escape_sequence),
        $.interpolation,
      )),
      token.immediate('\'\''),
    ),

    interpolation: $ => seq(
      token(prec(2, '${')),
      repeat(choice($._item, ';', ',')),
      '}',
    ),

    // A path, as in ./a/b.nix, ../c, /etc/d, ~/e or <nixpkgs>.
    path: _ => token(choice(
      /(\.\.?|~|[A-Za-z0-9._+\-]+)?(\/[A-Za-z0-9._+\-]+)+\/?/,
      /<[A-Za-z0-9._+\-]+(\/[A-Za-z0-9._+\-]+)*>/,
    )),

    // A URI, as in https://example.com/a.tar.gz.
    uri: _ => /[A-Za-z][A-Za-z0-9+\-.]*:[A-Za-z0-9%/?:@&=+$,\-_.!~*']+/,

    number: _ => token(choice(
      /[0-9]+/,
      /([0-9]+\.[0-9]*|\.[0-9]+)([eE][+-]?[0-9]+)?/,
    )),

    true: _ => 'true',

    false: _ => 'false',

    null: _ => 'null',

    operator: _ => token(choice(
      '+', '-', '*', '/', '++', '//', '==', '!=', '<', '>', '<=', '>=', '&&',
      '||', '!', '->', '|>', '<|',
    )),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_'-]*/,

    // A comment is # to the end of the line, or /* ... */.
    comment: _ => token(choice(
      /#[^\n]*/,
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
