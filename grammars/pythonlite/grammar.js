/**
 * @file A small grammar of Python
 * @license MIT
 */

// xo writes this grammar from the Python language reference, for the code
// blocks of Markdown (D145). It lives next to the fixture grammar python,
// and it copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A module is a list of items:
// keywords, names, attributes, calls, decorators, literals, operators and
// groups in parentheses, brackets or braces. A line break and the
// indentation are white space, so the grammar reads no block, and a wrong
// indentation does not change the tree. The highlight query finds the parts
// of a statement from the order of the items, such as the name after def or
// class.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "def". The token identifier is the word of
// the grammar. True, False and None are nodes of their own. The soft
// keywords, such as match and type, are identifiers.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// The grammar needs no external scanner. A string has a rule for each kind
// of quote, and a token for the content of each one. The content has a
// precedence above the comment, so that # in a string is not a comment. A
// raw string is one token. An f-string or a t-string holds a node
// interpolation for each {}, which holds the items of an expression.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue',
  'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global',
  'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass',
  'raise', 'return', 'try', 'while', 'with', 'yield',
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
 * backslash and, for an f-string, no brace.
 *
 * @param {string} q
 * @param {boolean} braces
 */
function content(q, braces) {
  const c = q[0];
  const no = `${c}\\\\${braces ? '{}' : ''}`;
  if (q.length === 1) {
    return new RegExp(`[^${no}\\n]+`);
  }
  // Up to two quotes can come in a string in three quotes.
  return new RegExp(`([^${no}]|${c}${c}?[^${no}])+`);
}

/**
 * Returns the rules of the strings and f-strings in quotes q.
 *
 * @param {string} name
 * @param {string} q
 */
function stringRules(name, q) {
  return {
    [`_string_${name}`]: $ => seq(
      token(seq(optional(/[uU]|[bB]/), q)),
      repeat(choice(
        token.immediate(prec(1, content(q, false))),
        $.escape_sequence,
        $._backslash,
      )),
      token.immediate(q),
    ),
    [`_fstring_${name}`]: $ => seq(
      token(seq(/[fFtT][rR]?|[rR][fFtT]/, q)),
      repeat(choice(
        token.immediate(prec(1, content(q, true))),
        $.escape_sequence,
        $._backslash,
        alias(token.immediate(prec(1, choice('{{', '}}'))), $.escape_sequence),
        $.interpolation,
      )),
      token.immediate(q),
    ),
  };
}

module.exports = grammar({
  name: 'pythonlite',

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
      $.decorator,
      $.string,
      $.number,
      $.true,
      $.false,
      $.none,
      $.ellipsis,
      $.operator,
      ':',
      ';',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of a call or a tuple.
    list: $ => seq('(', elements($), ')'),

    // A list or a subscript in brackets.
    array: $ => seq('[', elements($), ']'),

    // A dictionary or a set in braces.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The name after a dot, as in a.b, or a dot alone, as in from . import
    // x.
    attribute: $ => prec.right(seq('.', optional(choice($.identifier, $.call)))),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A decorator: @ and a dotted name with no space. Its arguments are a
    // group after it.
    decorator: _ => /@[A-Za-z_À-￿][A-Za-z0-9_À-￿]*(\.[A-Za-z_À-￿][A-Za-z0-9_À-￿]*)*/,

    string: $ => choice(
      ...QUOTES.flatMap(([name]) => [$[`_string_${name}`], $[`_fstring_${name}`]]),
      alias($._raw_string, '"'),
    ),

    ...Object.assign({}, ...QUOTES.map(([name, q]) => stringRules(name, q))),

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
      /\\N\{[^}]+\}/,
    ))),

    // A backslash that starts no escape sequence, as in "\d", is part of
    // the string.
    _backslash: _ => token.immediate(/\\[^\n]?/),

    // A {} of an f-string. A format specification after : reads as items.
    interpolation: $ => seq('{', repeat(choice($._item, ',', '!')), '}'),

    // An integer, a floating-point number or an imaginary number, in base
    // 10, 16, 8 or 2, with _ between two digits.
    number: _ => token(choice(
      /[0-9](_?[0-9])*(\.([0-9](_?[0-9])*)?)?([eE][+-]?[0-9](_?[0-9])*)?[jJ]?/,
      /\.[0-9](_?[0-9])*([eE][+-]?[0-9](_?[0-9])*)?[jJ]?/,
      /0[xX](_?[0-9a-fA-F])+/,
      /0[oO](_?[0-7])+/,
      /0[bB](_?[01])+/,
    )),

    true: _ => 'True',

    false: _ => 'False',

    none: _ => 'None',

    ellipsis: _ => '...',

    operator: _ => token(choice(
      '+', '-', '*', '**', '/', '//', '%', '@', '<<', '>>', '&', '|', '^',
      '~', ':=', '<', '>', '<=', '>=', '==', '!=', '->', '=', '+=', '-=',
      '*=', '/=', '//=', '%=', '@=', '&=', '|=', '^=', '>>=', '<<=', '**=',
    )),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[A-Za-z_À-￿][A-Za-z0-9_À-￿]*/,

    comment: _ => /#[^\n]*/,
  },
});
