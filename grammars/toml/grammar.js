/**
 * @file A small grammar of TOML
 * @license MIT
 */

// xo writes this grammar from the specification of TOML 1.0.0, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// document is a list of pairs, tables and arrays of tables. A table holds
// the pairs after its header, up to the next header. A line break is white
// space, so the grammar does not make sure that each pair is on a line of
// its own.
//
// A key is a bare key, a quoted key or a dotted key. A value is a string,
// a number, a boolean, a date or a time, an array or an inline table. A
// key and a value never come in the same place, so a word such as true or
// 1979 is a key before = and a value after it.
//
// The grammar needs no external scanner. A string on one line has a node
// for each escape sequence. A string on more than one line is one token,
// and a lenient pattern reads it up to the first three quotes.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'toml',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  rules: {
    document: $ => seq(
      repeat($.pair),
      repeat(choice($.table, $.table_array_element)),
    ),

    // A table: [name], and the pairs after it.
    table: $ => seq(
      '[',
      $._key,
      ']',
      repeat($.pair),
    ),

    // An element of an array of tables: [[name]], and the pairs after it.
    table_array_element: $ => seq(
      '[[',
      $._key,
      ']]',
      repeat($.pair),
    ),

    pair: $ => seq($._key, '=', $._value),

    _key: $ => choice($._simple_key, $.dotted_key),

    dotted_key: $ => seq($._simple_key, repeat1(seq('.', $._simple_key))),

    _simple_key: $ => choice($.bare_key, $.quoted_key),

    bare_key: _ => /[A-Za-z0-9_-]+/,

    quoted_key: $ => choice($._basic_string, $._literal_string),

    _value: $ => choice(
      $.string,
      $.integer,
      $.float,
      $.boolean,
      $.offset_date_time,
      $.local_date_time,
      $.local_date,
      $.local_time,
      $.array,
      $.inline_table,
    ),

    string: $ => choice(
      $._basic_string,
      $._literal_string,
      $._multiline_basic_string,
      $._multiline_literal_string,
    ),

    // A string in double quotes, with escape sequences. The content has a
    // precedence above the comment, so that # in a string is not a comment.
    _basic_string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[btnfr"\\e]/,
      /\\x[0-9a-fA-F]{2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{8}/,
    ))),

    // A string in single quotes, with no escape sequence.
    _literal_string: _ => /'[^'\n]*'/,

    // A string in three double quotes. A backslash escapes the character
    // after it, and up to two quotes can come in the string.
    _multiline_basic_string: _ => token(seq(
      '"""',
      repeat(choice(
        /[^"\\]/,
        /\\[\s\S]/,
        /""?[^"\\]/,
        /""?\\[\s\S]/,
      )),
      /"""(""?)?/,
    )),

    // A string in three single quotes, with no escape sequence.
    _multiline_literal_string: _ => token(seq(
      '\'\'\'',
      repeat(choice(
        /[^']/,
        /''?[^']/,
      )),
      /'''(''?)?/,
    )),

    // An integer in base 10, 16, 8 or 2, with _ between two digits.
    integer: _ => token(choice(
      /[+-]?(0|[1-9](_?[0-9])*)/,
      /0x[0-9a-fA-F](_?[0-9a-fA-F])*/,
      /0o[0-7](_?[0-7])*/,
      /0b[01](_?[01])*/,
    )),

    float: _ => token(choice(
      /[+-]?(0|[1-9](_?[0-9])*)\.[0-9](_?[0-9])*([eE][+-]?[0-9](_?[0-9])*)?/,
      /[+-]?(0|[1-9](_?[0-9])*)[eE][+-]?[0-9](_?[0-9])*/,
      /[+-]?(inf|nan)/,
    )),

    boolean: _ => choice('true', 'false'),

    offset_date_time: _ => token(
      /[0-9]{4}-[0-9]{2}-[0-9]{2}[Tt ][0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?([Zz]|[+-][0-9]{2}:[0-9]{2})/,
    ),

    local_date_time: _ => token(
      /[0-9]{4}-[0-9]{2}-[0-9]{2}[Tt ][0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?/,
    ),

    local_date: _ => /[0-9]{4}-[0-9]{2}-[0-9]{2}/,

    local_time: _ => /[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?/,

    // An array. A comma can come after the last value.
    array: $ => seq(
      '[',
      optional(seq(
        $._value,
        repeat(seq(',', $._value)),
        optional(','),
      )),
      ']',
    ),

    inline_table: $ => seq(
      '{',
      optional(seq(
        $.pair,
        repeat(seq(',', $.pair)),
        optional(','),
      )),
      '}',
    ),

    comment: _ => /#[^\n]*/,
  },
});
