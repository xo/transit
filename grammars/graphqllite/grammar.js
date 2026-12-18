/**
 * @file A small grammar of GraphQL
 * @license MIT
 */

// xo writes this grammar from the GraphQL specification of October 2021,
// for the code blocks of Markdown (D145). It lives next to the fixture
// grammar graphql, and it copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each definition. A document is a list of
// definitions, selection sets in braces and descriptions. A definition
// starts with one or more keywords, such as query or extend type, and holds
// the items after them up to its block in braces, or up to the next
// definition. A block, a list in parentheses and an array in brackets hold a
// flat list of items: names, variables, directives, literals, the
// punctuation, spreads and groups. The highlight query finds the parts of a
// definition from the order of the items, such as the name after type, or
// the type after : in the block of a type.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "type". The token name is the word of the
// grammar. A keyword is a keyword only at the start of a definition, and
// implements, on and repeatable only in a definition. So a field with the
// name of a keyword, as in { type }, is a name. The words true, false and
// null are names, and the highlight query finds them by their names.
//
// A comma is white space in GraphQL, but the grammar keeps it as an item.
//
// The grammar needs no external scanner. A string in double quotes has a
// node for each escape sequence. A block string in three double quotes is
// one token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords that start a definition.
const KEYWORDS = [
  'directive', 'enum', 'extend', 'fragment', 'input', 'interface',
  'mutation', 'query', 'scalar', 'schema', 'subscription', 'type', 'union',
];

module.exports = grammar({
  name: 'graphqllite',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.name,

  rules: {
    document: $ => repeat(choice($.definition, $.block, $.string)),

    // A definition: its keywords, the items after them, and its block.
    definition: $ => prec.right(seq(
      repeat1($.keyword),
      repeat($._head_item),
      optional($.block),
    )),

    keyword: _ => choice(...KEYWORDS),

    // The keywords that come after the first one in a definition.
    _definition_keyword: _ => choice('implements', 'on', 'repeatable'),

    _head_item: $ => choice(
      alias($._definition_keyword, $.keyword),
      $.name,
      $.variable,
      $.directive,
      $.list,
      $.array,
      ':',
      '=',
      '!',
      '|',
      '&',
      ',',
    ),

    _item: $ => choice(
      $.name,
      $.variable,
      $.directive,
      $.string,
      $.number,
      $.float,
      $.spread,
      $.list,
      $.array,
      $.block,
      ':',
      '=',
      '!',
      '|',
      '&',
      ',',
    ),

    // A selection set, the fields of a type, or an object value.
    block: $ => seq('{', repeat($._item), '}'),

    // The arguments of a field or a directive, or the variables of an
    // operation.
    list: $ => seq('(', repeat($._item), ')'),

    // A list type, as in [String!], or a list value.
    array: $ => seq('[', repeat($._item), ']'),

    // A fragment spread, as in ...Fields, or an inline fragment, as in
    // ... on User.
    spread: $ => prec.right(seq(
      '...',
      optional('on'),
      optional($.name),
    )),

    variable: _ => /\$[_A-Za-z][_0-9A-Za-z]*/,

    directive: _ => /@[_A-Za-z][_0-9A-Za-z]*/,

    // A string in double quotes, or a block string in three double quotes.
    // The content of a string has a precedence above the comment, so that #
    // in a string is not a comment.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\\n]+/)),
          $.escape_sequence,
        )),
        token.immediate('"'),
      ),
      $._block_string,
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\["\\/bfnrt]/,
      /\\u[0-9a-fA-F]{4}/,
      /\\u\{[0-9a-fA-F]+\}/,
    ))),

    // A block string. A backslash before three quotes escapes them, and up
    // to two quotes can come in the string.
    _block_string: _ => token(prec(1, seq(
      '"""',
      repeat(choice(
        /[^"\\]/,
        /\\"""/,
        /\\/,
        /""?[^"\\]/,
        /""?\\/,
      )),
      '"""',
    ))),

    number: _ => /-?(0|[1-9][0-9]*)/,

    float: _ => token(choice(
      /-?(0|[1-9][0-9]*)\.[0-9]+([eE][+-]?[0-9]+)?/,
      /-?(0|[1-9][0-9]*)[eE][+-]?[0-9]+/,
    )),

    name: _ => /[_A-Za-z][_0-9A-Za-z]*/,

    comment: _ => /#[^\n]*/,
  },
});
