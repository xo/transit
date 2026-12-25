/**
 * @file A small grammar of Luau
 * @license MIT
 */

// xo writes this grammar from the documentation of Luau, for the code
// blocks of Markdown (D145). Luau is the language of Roblox, and it comes
// from Lua 5.1. The grammar copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A chunk is a list of items:
// keywords, names, fields, calls, literals, operators and groups in
// parentheses, brackets or braces. A line break is white space, so a
// statement has no end. The highlight query finds the parts of a statement
// from the order of the items, such as the name after function.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "function". The token identifier is the word
// of the grammar. The words type and export are names, because a program
// also calls the function type. The highlight query finds the words where
// they start a declaration of a type. nil, true and false are nodes of
// their own.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// A colon is an item. The highlight query reads a call after a colon as a
// method, as in a:b(), and a name after a colon as a type, as in a: number.
//
// The grammar needs no external scanner. A string in back quotes holds a
// node interpolation for each {}, which holds the items of an expression. A
// long string or a long comment ends at the first closing long bracket of
// its level, such as ]==] for [==[. A regular expression cannot count the
// signs =, so the grammar has a pattern for each level from 0 to MAX_LEVEL.
// A long bracket of a higher level is not a string. Its brackets are
// groups, and its text reads as items.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'and', 'break', 'continue', 'do', 'else', 'elseif', 'end', 'for',
  'function', 'if', 'in', 'local', 'not', 'or', 'repeat', 'return', 'then',
  'until', 'while',
];

// The highest level of a long bracket that the grammar reads, as in
// [====[ for level 4.
const MAX_LEVEL = 4;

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
 * Returns the pattern of a long bracket of level n, from the opening
 * bracket, such as [==[, to the first closing bracket of the same level,
 * such as ]==].
 *
 * The pattern follows the states of a scan of the text. After a ], the scan
 * counts the signs = up to n. Another ] starts the count again, and any
 * other character returns to the text. A ] after exactly n signs ends the
 * long bracket.
 *
 * @param {number} n
 */
function longBracket(n) {
  const eq = '='.repeat(n);
  // A ], and then each run of fewer than n signs = with a ] after it.
  const close = n === 0 ? '\\]' : `\\](={0,${n - 1}}\\])*`;
  // The ways to return to the text after close.
  const back = n === 0 ? '[^\\]]' : `(={0,${n - 1}}[^\\]=]|={${n}}[^\\]])`;
  return `\\[${eq}\\[([^\\]]|${close}${back})*${close}${eq}\\]`;
}

// The long brackets of each level up to MAX_LEVEL.
const LONG_BRACKETS = Array.from({length: MAX_LEVEL + 1}, (_, n) => longBracket(n));

module.exports = grammar({
  name: 'luau',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    chunk: $ => seq(
      optional($.hash_bang_line),
      repeat(choice($._item, ',', ')', ']', '}')),
    ),

    hash_bang_line: _ => /#![^\n]*/,

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.field,
      $.call,
      $.string,
      $.interpolated_string,
      $.number,
      $.nil,
      $.true,
      $.false,
      $.vararg,
      $.attribute,
      $.operator,
      ';',
      ':',
      '::',
      $.list,
      $.array,
      $.table,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of a call.
    list: $ => seq('(', elements($), ')'),

    // An index in brackets, or the key of a field of a table, as in [k] = v.
    array: $ => seq('[', elements($), ']'),

    // A table or the type of a table. A ; is an item, so a field that ends
    // in ; runs on to the next ,.
    table: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The name after a dot, as in a.b or a.b().
    field: $ => seq('.', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // An attribute of a function, as in @native or @[deprecated {}].
    attribute: $ => seq('@', choice(
      alias(token.immediate(/[A-Za-z_][A-Za-z0-9_]*/), $.identifier),
      $.array,
    )),

    // A string in quotes, or a long string in long brackets.
    string: $ => choice(
      seq('"', repeat(choice($._double_content, $.escape_sequence)), '"'),
      seq('\'', repeat(choice($._single_content, $.escape_sequence)), '\''),
      $._long_string,
    ),

    _double_content: _ => token.immediate(prec(1, /[^"\\\n]+/)),

    _single_content: _ => token.immediate(prec(1, /[^'\\\n]+/)),

    // A backslash before another character is an error of Luau, but it does
    // not end the string.
    escape_sequence: _ => token.immediate(prec(1, seq('\\', choice(
      /[0-9]{1,3}/,
      /x[0-9a-fA-F]{2}/,
      /u\{[0-9a-fA-F]+\}/,
      /z\s*/,
      /[^0-9xz]/,
    )))),

    _long_string: _ => token(choice(...LONG_BRACKETS.map(b => new RegExp(b)))),

    // A string in back quotes, as in `count = {count}`.
    interpolated_string: $ => seq(
      '`',
      repeat(choice(
        token.immediate(prec(1, /[^`\\{]+/)),
        $.escape_sequence,
        $.interpolation,
      )),
      token.immediate('`'),
    ),

    interpolation: $ => seq(token.immediate('{'), elements($), '}'),

    // An integer or a float, in base 10, 16 or 2, with _ between digits.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9_]*)?([eE][+-]?[0-9_]+)?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9_]+)?/,
      /0[xX][0-9a-fA-F_]+/,
      /0[bB][01_]+/,
    )),

    nil: _ => 'nil',

    true: _ => 'true',

    false: _ => 'false',

    vararg: _ => '...',

    // The highlight query finds the first operators by their anonymous
    // nodes.
    operator: _ => choice(
      '=', '->', '|', '&', '?', '<', '>',
      token(choice(
        '+', '-', '*', '/', '//', '%', '^', '#', '==', '~=', '<=', '>=',
        '..', '+=', '-=', '*=', '/=', '//=', '%=', '^=', '..=',
      )),
    ),

    // The rule comes after the rules that hold keywords, such as nil,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    // A comment is -- to the end of the line, or -- and a long bracket. A
    // comment of one line cannot start with a long bracket, so that the
    // code after a long comment on the same line is code.
    comment: _ => token(choice(
      /--([^\[\n][^\n]*|\[=*([^\[=\n][^\n]*)?)?/,
      ...LONG_BRACKETS.map(b => new RegExp(`--${b}`)),
    )),
  },
});
