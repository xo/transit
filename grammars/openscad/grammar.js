/**
 * @file A small grammar of OpenSCAD
 * @license MIT
 */

// xo writes this grammar from the OpenSCAD User Manual and its language
// reference, for the code blocks of Markdown (D145). It copies no grammar of
// another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A text is a list of items:
// keywords, names, member accesses, calls, literals, operators, includes
// and groups in parentheses, brackets or braces. A group holds its items in
// nodes element, one for each part between two commas, so that an anchor of
// a query can find the first item of a part. The highlight query finds the
// parts of a definition from the order of the items, such as the name after
// module.
//
// The reserved words are one node keyword. The names of the built-in modules
// and functions, such as cube and sin, and the constants, such as true and
// PI, are identifiers, and the highlight query finds them by their names. A
// name that starts with $, as in $fn, is a node special_variable.
//
// A call is a name and a group in parentheses. A space can come between
// them, as in translate ([1, 2, 3]). A keyword before a group, as in
// for (i = [0:9]), is not a call.
//
// The signs that change how OpenSCAD shows a part, as in #cube(1); or
// %cube(1);, are operators, and the highlight query finds them by their
// place.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'assert', 'each', 'echo', 'else', 'for', 'function', 'if', 'let', 'module',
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
  name: 'openscad',

  extras: $ => [
    /[\s\uFEFF]/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    source_file: $ => repeat(choice($._item, ',', ')', ']', '}')),

    _item: $ => choice(
      $.keyword,
      $.include,
      $.identifier,
      $.special_variable,
      $.member,
      $.call,
      $.string,
      $.number,
      $.operator,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A file, as in include <lib/gears.scad> or use <parts.scad>.
    include: $ => prec.right(seq(
      field('keyword', alias($._include_keyword, $.keyword)),
      optional(field('path', $.path)),
    )),

    _include_keyword: _ => choice('include', 'use'),

    path: _ => /<[^>\n]*>/,

    // A group in parentheses, such as the parameters of a module.
    list: $ => seq('(', elements($), ')'),

    // A vector, a range or an index, as in [1, 2, 3], [0:2:10] or v[0].
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as the children of a module.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The name after a dot, as in v.x.
    member: $ => seq('.', $.identifier),

    // A call. A call can come right after a call, as in f(x)(y), where the
    // second group is a list.
    call: $ => prec(1, seq(
      field('name', $.identifier),
      '(',
      elements($),
      ')',
    )),

    // A string. The content has a precedence above the comment, so that //
    // in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9A-Fa-f]{2}/,
      /\\u[0-9A-Fa-f]{4}/,
      /\\U[0-9A-Fa-f]{6}/,
      /\\[^\n]/,
    ))),

    number: _ => token(choice(
      /[0-9]+([eE][+-]?[0-9]+)?/,
      /[0-9]+\.[0-9]*([eE][+-]?[0-9]+)?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?/,
      /0[xX][0-9A-Fa-f]+/,
    )),

    operator: _ => choice('=', '#', '%', '!', '*', token(choice(
      '+', '-', '/', '^', '<', '<=', '==', '!=', '>=', '>', '&&', '||', '?',
      '&', '|', '~', '<<', '>>', '...',
    ))),

    special_variable: _ => /\$[A-Za-z0-9_]+/,

    // A name. It can start with a digit, as in 2d_shape.
    identifier: _ => /[0-9]*[A-Za-z_][A-Za-z0-9_]*/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
