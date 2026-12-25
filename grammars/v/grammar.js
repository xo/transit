/**
 * @file A small grammar of V
 * @license MIT
 */

// xo writes this grammar from the documentation of V, for the code blocks of
// Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A source file
// is a list of items: keywords, names, literals, operators, function calls
// and groups in parentheses, brackets or braces. A group holds its items in
// nodes element, one for each part between two commas. The highlight query
// finds the parts of a declaration from the order of the items, such as the
// name after fn.
//
// Each reserved word is a node keyword, which holds an anonymous node with
// the name of the word, such as "fn". A line break is white space, so the
// fields of a struct are items in a row.
//
// A function call is a name with ( right after it, with no space. The name
// of a function that a declaration makes is a call too.
//
// A string is in single or double quotes. It can span lines, and it holds
// substitutions, as in 'a ${b:.2f}'. A raw string, as in r'a\b', is one
// token.
//
// The grammar needs no external scanner. A comment is // to the end of the
// line, or /* ... */. A block comment can hold other block comments, to a
// depth of three.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  '__global', '__offsetof', 'as', 'asm', 'assert', 'atomic', 'break',
  'const', 'continue', 'defer', 'else', 'enum', 'fn', 'for', 'go', 'goto',
  'if', 'implements', 'import', 'in', 'interface', 'is', 'isreftype',
  'lock', 'match', 'module', 'mut', 'or', 'pub', 'return', 'rlock',
  'select', 'shared', 'sizeof', 'spawn', 'static', 'struct', 'type',
  'typeof', 'union', 'unsafe', 'volatile',
];

/**
 * Returns the pattern of a block comment that holds other block comments to
 * a depth of n. The text of a comment holds no start and no end of a
 * comment, except in the comments that it holds.
 *
 * @param {number} n
 */
function blockComment(n) {
  const unit = '[^*/]|\\*+[^*/]|/+[^*/]';
  const nested = n === 0 ? '' : `|/*${blockComment(n - 1)}`;
  return `/\\*(${unit}${nested})*\\*+/`;
}

/**
 * Returns the elements of a group, with a comma between two of them. An
 * element can be empty.
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(optional($.element), repeat(seq(',', optional($.element))));
}

/**
 * Returns the parts of a string between two quotes. The content has a
 * precedence above the comment, so that // in a string is not a comment.
 *
 * @param {GrammarSymbols<string>} $
 * @param {string} quote
 * @param {RegExp} content
 */
function quoted($, quote, content) {
  return seq(
    choice(quote, `c${quote}`, `js${quote}`),
    repeat(choice(
      token.immediate(prec(1, content)),
      token.immediate(prec(1, '$')),
      $.escape_sequence,
      $.interpolation,
    )),
    token.immediate(quote),
  );
}

module.exports = grammar({
  name: 'v',

  extras: $ => [
    /\s/,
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
      $.identifier,
      $.special_name,
      $.comptime,
      $.directive,
      $.attribute,
      $.selector,
      $.call,
      $.string,
      $.raw_string,
      $.rune,
      $.number,
      $.operator,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the receiver of a method.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an array, an index or the type
    // parameters of a function.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block, a map or a value of a struct.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // An attribute, as in @[inline] or @['/users'; get].
    attribute: $ => seq('@[', elements($), ']'),

    // A name of the compiler, as in @FN, or a keyword that is a name, as in
    // @type.
    special_name: _ => /@[A-Za-z_][A-Za-z0-9_]*/,

    // A word of the compile time, as in $if, $for, $tmpl or $env.
    comptime: _ => /\$[A-Za-z_][A-Za-z0-9_]*/,

    // A line for the C compiler, as in #include <stdio.h>, or a #! line.
    directive: _ => /#[A-Za-z!][^\n]*/,

    // The part after a dot: a name, a call, a keyword, or a name of the
    // compile time, as in x.$(field.name).
    selector: $ => seq('.', choice(
      $.identifier,
      $.call,
      $.keyword,
      $.special_name,
      $.comptime,
      seq('$', $.list),
    )),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A string in single or double quotes. The letter c before it makes a
    // string of C, and js makes a string of JavaScript.
    string: $ => choice(
      quoted($, '\'', /[^'\\$]+/),
      quoted($, '"', /[^"\\$]+/),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9a-fA-F]{2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{8}/,
      /\\[0-7]{3}/,
      /\\[^0-7]/,
      /\\[0-7]/,
    ))),

    // A substitution, as in ${price:.2f}, or $name in older code.
    interpolation: $ => choice(
      alias(token.immediate(prec(1, /\$[A-Za-z_][A-Za-z0-9_]*/)), $.identifier),
      seq(
        token.immediate(prec(1, '${')),
        optional($.element),
        optional($.format),
        '}',
      ),
    ),

    // The format of a substitution, as in :.2f, :05d or :-10s.
    format: _ => /:[+\-]?[0-9]*(\.[0-9]+)?[A-Za-z]?/,

    raw_string: _ => /r('[^']*'|"[^"]*")/,

    // A rune in back quotes, as in `a` or `\n`.
    rune: _ => /`([^`\\\n]|\\[^\n])+`/,

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with _
    // between digits. A dot is part of a number only before a digit, so that
    // 0..10 is a range.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9_]+)?/,
      /0[xX][0-9a-fA-F_]+/,
      /0[oO][0-7_]+/,
      /0[bB][01_]+/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '&', '|', '^', '~', '<<', '>>', '>>>', '+=',
      '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>=', '&&',
      '||', '&&=', '||=', '!', '?', '<-', '++', '--', '==', '!=', '<', '>',
      '<=', '>=', '=', ':=', '..', '...', '#',
    )),

    // The rule comes after the rule keyword, because the token that comes
    // first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    comment: _ => token(choice(
      /\/\/[^\n]*/,
      new RegExp(blockComment(3)),
    )),
  },
});
