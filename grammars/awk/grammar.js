/**
 * @file A small grammar of Awk
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// definition of awk in POSIX and the manual of gawk. It copies no grammar
// of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It does not read the form of each rule and statement. A program is a list
// of items: keywords, names, fields such as $1, calls, literals, regular
// expressions, operators, newlines and groups in parentheses, brackets or
// braces. The highlight query finds the parts of a rule from the order of
// the items, such as the name after function.
//
// A / starts a regular expression where an operand can start, and it is a
// division after an operand, as in a / b. So the grammar puts the items in
// two classes. An operand is a name, a field, a call, a literal or a group
// in parentheses or brackets. After an operand, the next item is another
// operand, a division or an item that is not an operand, but never a
// regular expression.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "function". The token identifier is the word
// of the grammar.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'BEGIN', 'END', 'BEGINFILE', 'ENDFILE', 'function', 'func', 'if', 'else',
  'while', 'for', 'do', 'break', 'continue', 'next', 'nextfile', 'exit',
  'return', 'delete', 'getline', 'print', 'printf', 'in', 'switch', 'case',
  'default',
];

/**
 * Returns a list of items in which a regular expression never comes right
 * after an operand.
 *
 * @param {GrammarSymbols<string>} $
 */
function items($) {
  return seq(
    repeat(choice(
      $._other,
      $.regex,
      seq($._operands, choice($._other, alias('/', $.operator))),
    )),
    optional($._operands),
  );
}

module.exports = grammar({
  name: 'awk',

  extras: $ => [
    /[ \t\r\f]/,
    /\\\r?\n/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    program: $ => items($),

    _operands: $ => repeat1($._operand),

    _operand: $ => choice(
      $.identifier,
      $.field,
      $.call,
      $.string,
      $.number,
      $.parenthesized,
      $.array,
    ),

    // An item that is not an operand.
    _other: $ => choice(
      $.keyword,
      $.operator,
      $.block,
      ',',
      ';',
      '\n',
    ),

    keyword: _ => choice(...KEYWORDS),

    parenthesized: $ => seq('(', items($), ')'),

    // An index, as in a[i] or a[i, j].
    array: $ => seq('[', items($), ']'),

    // An action or a block in braces.
    block: $ => seq('{', items($), '}'),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      items($),
      ')',
    ),

    // A field, such as $0, $NF or $i.
    field: _ => /\$([0-9]+|[A-Za-z_][A-Za-z0-9_]*)/,

    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, /\\([\\"\/abfnrtv]|[0-7]{1,3}|.)/)),

    number: _ => token(choice(
      /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?/,
      /0[xX][0-9a-fA-F]+/,
    )),

    // A regular expression, as in /^a+$/.
    regex: _ => /\/([^\/\\\n\[]|\\.|\[\^?\]?([^\]\\\n]|\\.)*\])*\//,

    // The operators but /. A / is an operator only after an operand.
    operator: _ => token(choice(
      '+', '-', '*', '%', '^', '**', '!', '>', '<', '|', '|&', '?', ':',
      '~', '!~', '$', '=', '+=', '-=', '*=', '/=', '%=', '^=', '**=', '==',
      '<=', '>=', '!=', '++', '--', '&&', '||', '>>',
    )),

    comment: _ => token(prec(-1, /#[^\n]*/)),
  },
});
