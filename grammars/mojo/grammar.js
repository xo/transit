/**
 * @file A small grammar of Mojo
 * @license MIT
 */

// xo writes this grammar from the manual of Mojo, for the code blocks of
// Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A module is a list of items:
// keywords, names, attributes, calls, decorators, literals, operators and
// groups in parentheses, brackets or braces. A line break and the
// indentation are white space, so the grammar reads no block. The highlight
// query finds the parts of a statement from the order of the items, such as
// the name after fn, the parameters in brackets and the arguments in
// parentheses.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "struct". The token identifier is the word
// of the grammar. The words of an argument convention, such as mut, out,
// ref and read, are names, because a program also uses them as names. The
// highlight query finds them before another name. True, False and None are
// nodes of their own.
//
// A call is a name with ( right after it, with no space. A call with
// parameters, as in List[Int](1, 2), is a name and two groups. A group
// holds its items in nodes element, one for each part between two commas,
// so that an anchor of a query can find the first item of a part.
//
// The grammar needs no external scanner. A string has a rule for each kind
// of quote, and a token for the content of each one. The content has a
// precedence above the comment, so that # in a string is not a comment. A
// raw string is one token. A t-string holds a node interpolation for each
// {}, which holds the items of an expression.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'alias', 'and', 'as', 'assert', 'async', 'await', 'borrowed', 'break',
  'class', 'comptime', 'continue', 'def', 'del', 'elif', 'else', 'except',
  'finally', 'fn', 'for', 'from', 'global', 'if', 'import', 'in', 'inout',
  'is', 'lambda', 'nonlocal', 'not', 'or', 'owned', 'pass', 'raise',
  'raises', 'return', 'struct', 'trait', 'try', 'var', 'where', 'while',
  'with', 'yield',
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
 * backslash and, for a t-string, no brace.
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
 * Returns the rules of the strings and t-strings in quotes q.
 *
 * @param {string} name
 * @param {string} q
 */
function stringRules(name, q) {
  return {
    [`_string_${name}`]: $ => seq(
      q,
      repeat(choice(
        token.immediate(prec(1, content(q, false))),
        $.escape_sequence,
        $._backslash,
      )),
      token.immediate(q),
    ),
    [`_tstring_${name}`]: $ => seq(
      token(seq(/[tT][rR]?|[rR][tT]/, q)),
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
  name: 'mojo',

  extras: $ => [
    /\s/,
    /\\\r?\n/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    module: $ => seq(
      optional($.hash_bang_line),
      repeat(choice($._item, ',', ')', ']', '}')),
    ),

    hash_bang_line: _ => token(prec(1, /#![^\n]*/)),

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

    // A list, a subscript or the parameters of a function or a struct, in
    // brackets.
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

    // A decorator: @ and a dotted name with no space, as in
    // @always_inline. Its arguments are a group after it.
    decorator: _ => /@[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*/,

    string: $ => choice(
      ...QUOTES.flatMap(([name]) => [$[`_string_${name}`], $[`_tstring_${name}`]]),
      alias($._raw_string, '"'),
    ),

    ...Object.assign({}, ...QUOTES.map(([name, q]) => stringRules(name, q))),

    // A raw string. A backslash keeps the character after it in the string.
    _raw_string: _ => token(seq(
      /[rR]/,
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

    // A {} of a t-string. A format specification after : reads as items.
    interpolation: $ => seq('{', repeat(choice($._item, ',', '!')), '}'),

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with _
    // between two digits.
    number: _ => token(choice(
      /[0-9](_?[0-9])*(\.([0-9](_?[0-9])*)?)?([eE][+-]?[0-9](_?[0-9])*)?/,
      /\.[0-9](_?[0-9])*([eE][+-]?[0-9](_?[0-9])*)?/,
      /0[xX](_?[0-9a-fA-F])+/,
      /0[oO](_?[0-7])+/,
      /0[bB](_?[01])+/,
    )),

    true: _ => 'True',

    false: _ => 'False',

    none: _ => 'None',

    ellipsis: _ => '...',

    // The highlight query finds the first operators by their anonymous
    // nodes. A ^ after a value moves the value.
    operator: _ => choice(
      '=', '->', '*', '**', '&',
      token(choice(
        '+', '-', '/', '//', '%', '@', '<<', '>>', '|', '^', '~', ':=', '<',
        '>', '<=', '>=', '==', '!=', '+=', '-=', '*=', '/=', '//=', '%=',
        '@=', '&=', '|=', '^=', '>>=', '<<=', '**=',
      )),
    ),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the same
    // text.
    // A name in back quotes can hold any character, as in `+`.
    identifier: _ => /[A-Za-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*|`[^`\n]+`/,

    comment: _ => /#[^\n]*/,
  },
});
