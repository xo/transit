/**
 * @file A small grammar of Starlark
 * @license MIT
 */

// xo writes this grammar from the specification of the Starlark language,
// for the code blocks of Markdown (D145). It serves the files of Bazel and
// Buck too. It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It does
// not read the form of each statement. A file is a list of items: keywords,
// names, attributes, calls, literals, operators and groups in parentheses,
// brackets or braces. A line break and the indentation are white space, so
// the grammar reads no block. The highlight query finds the parts of a
// statement from the order of the items, such as the name after def.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "def". The token identifier is the word of
// the grammar. True, False and None are nodes of their own. The words that
// Starlark reserves for later, such as class and import, are keywords too.
// load is a name, so a load statement reads as a call.
//
// The sign = is an anonymous node, so that the highlight query can find an
// argument by name, as in name = "x".
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// The grammar needs no external scanner. A string has a rule for each kind
// of quote, and a token for the content of each one. The content has a
// precedence above the comment, so that # in a string is not a comment. A
// raw string is one token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue',
  'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global',
  'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or',
  'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
];

// The kinds of quote, with the name of each rule.
const QUOTES = [
  ['double', '"'],
  ['single', '\''],
  ['triple_double', '"""'],
  ['triple_single', '\'\'\''],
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

/**
 * Returns the pattern of the content of a string between quotes q, with no
 * backslash.
 *
 * @param {string} q
 */
function content(q) {
  const c = q[0];
  const no = `${c}\\\\`;
  if (q.length === 1) {
    return new RegExp(`[^${no}\\n]+`);
  }
  // Up to two quotes can come in a string in three quotes.
  return new RegExp(`([^${no}]|${c}${c}?[^${no}])+`);
}

module.exports = grammar({
  name: 'starlark',

  extras: $ => [
    /\s/,
    /\\\r?\n/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    module: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.attribute,
      $.call,
      $.string,
      $.number,
      $.true,
      $.false,
      $.none,
      $.operator,
      '=',
      ':',
      ';',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of a call or a tuple.
    list: $ => seq('(', elements($), ')'),

    // A list or an index in brackets.
    array: $ => seq('[', elements($), ']'),

    // A dictionary in braces.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The name after a dot, as in a.b.
    attribute: $ => seq('.', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    string: $ => choice(
      ...QUOTES.map(([name]) => $[`_string_${name}`]),
      alias($._raw_string, '"'),
    ),

    ...Object.assign({}, ...QUOTES.map(([name, q]) => ({
      [`_string_${name}`]: $ => seq(
        token(seq(optional(/[bB]/), q)),
        repeat(choice(
          token.immediate(prec(1, content(q))),
          $.escape_sequence,
          $._backslash,
        )),
        token.immediate(q),
      ),
    }))),

    // A raw string or a raw bytes string. A backslash keeps the character
    // after it in the string.
    _raw_string: _ => token(seq(
      /[rR][bB]?|[bB][rR]/,
      choice(
        /"([^"\\\n]|\\[^\n])*"/,
        /'([^'\\\n]|\\[^\n])*'/,
        /"""([^"\\]|\\[\s\S]|""?([^"\\]|\\[\s\S]))*"""/,
        /'''([^'\\]|\\[\s\S]|''?([^'\\]|\\[\s\S]))*'''/,
      ),
    )),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[\\'"abfnrtv\n]/,
      /\\[0-7]{1,3}/,
      /\\x[0-9a-fA-F]{2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{8}/,
    ))),

    // A backslash that starts no escape sequence, as in "\d", is part of
    // the string.
    _backslash: _ => token.immediate(/\\[^\n]?/),

    // An integer or a floating-point number, in base 10, 16 or 8.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?/,
      /0[xX][0-9a-fA-F]+/,
      /0[oO][0-7]+/,
    )),

    true: _ => 'True',

    false: _ => 'False',

    none: _ => 'None',

    operator: _ => token(choice(
      '+', '-', '*', '**', '/', '//', '%', '<<', '>>', '&', '|', '^', '~',
      '<', '>', '<=', '>=', '==', '!=', '->', '+=', '-=', '*=', '/=',
      '//=', '%=', '&=', '|=', '^=', '>>=', '<<=',
    )),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    comment: _ => /#[^\n]*/,
  },
});
