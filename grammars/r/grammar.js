/**
 * @file A small grammar of R
 * @license MIT
 */

// xo writes this grammar from the R language definition, for the code blocks
// of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It does
// not read the form of each expression. A program is a list of items:
// keywords, names, calls, names with a namespace, literals, operators and
// groups in parentheses, brackets or braces. A line break is white space, so
// the grammar does not find the end of an expression. The highlight query
// finds the parts of an expression from the order of the items, such as the
// name before <- function.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "function". The token identifier is the word
// of the grammar. TRUE, FALSE, NULL, Inf, NaN and the NA constants are nodes
// of their own. \ before the parameters of a function, as in \(x) x + 1, is
// a keyword too.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part, such as the name of
// an argument. [[ is two brackets.
//
// The grammar needs no external scanner. A string holds a node
// escape_sequence for each escape. A raw string, as in r"(...)", is one
// token, with up to two dashes, as in r"--[...]--".

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'break', 'else', 'for', 'function', 'if', 'in', 'next', 'repeat', 'return',
  'while',
];

// The NA constants.
const NA = ['NA', 'NA_character_', 'NA_complex_', 'NA_integer_', 'NA_real_'];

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
 * Escapes the characters of text for a regular expression.
 *
 * @param {string} text
 */
function quote(text) {
  return text.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&');
}

/**
 * Returns the pattern of a raw string from the open bracket to the end: the
 * text up to the first close bracket that the dashes and the quote follow.
 *
 * @param {string} open
 * @param {string} close
 * @param {string} dashes
 * @param {string} q
 */
function rawString(open, close, dashes, q) {
  const c = quote(close);
  const rest = dashes + q;
  // The proper prefixes of rest: the runs of dashes that can follow a close
  // bracket in the text.
  const prefixes = [];
  for (let i = 1; i < rest.length; i++) {
    prefixes.push(quote(rest.slice(0, i)));
  }
  // A close bracket and a prefix, before another close bracket.
  const partial = prefixes.length > 0 ? `(${c}+(${prefixes.join('|')}))*` : '';
  const units = [`[^${c}]`];
  for (let i = 0; i < rest.length; i++) {
    const p = quote(rest.slice(0, i));
    units.push(`${partial}${c}+${p}[^${c}${quote(rest[i])}]`);
  }
  return `${quote(open)}(${units.join('|')})*${partial}${c}+${quote(rest)}`;
}

/**
 * Returns the pattern of each raw string, as in r"(...)" or R'--[...]--'.
 */
function rawStrings() {
  const out = [];
  for (const q of ['"', '\'']) {
    for (const [open, close] of [['(', ')'], ['[', ']'], ['{', '}']]) {
      for (const dashes of ['', '-', '--']) {
        out.push(`${quote(q)}${quote(dashes)}${rawString(open, close, dashes, q)}`);
      }
    }
  }
  return new RegExp(`[rR](${out.join('|')})`);
}

module.exports = grammar({
  name: 'r',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    program: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      alias($._backquoted, $.identifier),
      $.call,
      $.namespace,
      $.string,
      $.number,
      $.true,
      $.false,
      $.null,
      $.na,
      $.inf,
      $.nan,
      $.operator,
      '=',
      '<-',
      '<<-',
      '->',
      '->>',
      '$',
      '@',
      ';',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS, '\\'),

    // A group in parentheses, such as the arguments of a call.
    list: $ => seq('(', elements($), ')'),

    // An index in brackets, as in x[1] or x[[1]].
    array: $ => seq('[', elements($), ']'),

    // A block in braces.
    object: $ => seq('{', repeat(choice($._item, ',')), '}'),

    element: $ => repeat1($._item),

    call: $ => seq(
      field('name', choice($.identifier, alias($._backquoted, $.identifier))),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A name with a namespace, as in stats::sd or pkg:::f(x).
    namespace: $ => seq(
      field('namespace', $.identifier),
      choice('::', ':::'),
      choice($.identifier, $.call),
    ),

    string: $ => choice(
      seq(
        '"',
        repeat(choice(token.immediate(prec(1, /[^"\\]+/)), $.escape_sequence)),
        token.immediate('"'),
      ),
      seq(
        '\'',
        repeat(choice(token.immediate(prec(1, /[^'\\]+/)), $.escape_sequence)),
        token.immediate('\''),
      ),
      alias($._raw_string, '"'),
    ),

    _raw_string: _ => token(prec(1, rawStrings())),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9a-fA-F]{1,2}/,
      /\\[0-7]{1,3}/,
      /\\u\{[0-9a-fA-F]{1,4}\}/,
      /\\u[0-9a-fA-F]{1,4}/,
      /\\U\{[0-9a-fA-F]{1,8}\}/,
      /\\U[0-9a-fA-F]{1,8}/,
      /\\[^\n]/,
    ))),

    // An integer with L, a double, a hexadecimal number, or a complex number
    // with i.
    number: _ => token(prec(1, choice(
      /([0-9]+(\.[0-9]*)?|\.[0-9]+)([eE][+-]?[0-9]+)?[Li]?/,
      /0[xX][0-9a-fA-F]+(\.[0-9a-fA-F]*)?([pP][+-]?[0-9]+)?[Li]?/,
    ))),

    true: _ => 'TRUE',

    false: _ => 'FALSE',

    null: _ => 'NULL',

    na: _ => choice(...NA),

    inf: _ => 'Inf',

    nan: _ => 'NaN',

    // An operator, as in + or |>, or an operator of the user, as in %in%.
    operator: _ => token(choice(
      '+', '-', '*', '/', '^', '<', '>', '<=', '>=', '==', '!=', '!', '&',
      '&&', '|', '||', '~', '?', ':', '|>', '**',
      /%[^%\n]*%/,
    )),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[A-Za-z.\u00C0-\uFFFF][A-Za-z0-9._\u00C0-\uFFFF]*/,

    // A name in backquotes, as in `my var`, is a node identifier.
    _backquoted: _ => /`([^`\\]|\\[^\n])*`/,

    comment: _ => /#[^\n]*/,
  },
});
