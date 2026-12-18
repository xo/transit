/**
 * @file A small grammar of JSON, for the code blocks of Markdown
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145). It sits
// next to the fixture grammar json, which stays for the tests of phase 3,
// and it copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// reads JSON, JSON with comments (jsonc), JSON Lines (jsonl) and the common
// forms of JSON5:
//
//   - A comment is // to the end of the line, or /* ... */.
//   - A comma can come after the last item of an object or an array, and
//     two commas can come together.
//   - A text holds any number of values, so each line of JSON Lines is a
//     value.
//   - A key can be a name with no quotes, and a string can be in single
//     quotes.
//   - A number can have a sign, a hexadecimal form, a dot at the start or
//     the end, and the words Infinity and NaN.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'jsonlite',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A text is a list of values. A comma or a colon between two values is
    // not an error, so that a part of a larger text highlights too.
    document: $ => repeat(choice($._value, ',', ':')),

    _value: $ => choice(
      $.object,
      $.array,
      $.string,
      $.number,
      $.true,
      $.false,
      $.null,
      $.identifier,
    ),

    object: $ => seq('{', repeat(choice($.pair, ',')), '}'),

    pair: $ => seq(
      field('key', choice($.string, $.identifier, $.number)),
      ':',
      field('value', $._value),
    ),

    array: $ => seq('[', repeat(choice($._value, ',')), ']'),

    // A string is in double or single quotes. It ends at the end of the
    // line when its closing quote is missing, so that one bad string does
    // not change the rest of the text.
    string: $ => choice(
      seq('"', repeat(choice($._double_content, $.escape_sequence)), '"'),
      seq('\'', repeat(choice($._single_content, $.escape_sequence)), '\''),
    ),

    _double_content: _ => token.immediate(prec(1, /[^"\\\n]+/)),

    _single_content: _ => token.immediate(prec(1, /[^'\\\n]+/)),

    escape_sequence: _ => token.immediate(seq('\\', choice(
      /u[0-9a-fA-F]{4}/,
      /x[0-9a-fA-F]{2}/,
      /[^ux]/,
    ))),

    number: _ => token(seq(
      optional(choice('-', '+')),
      choice(
        /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?/,
        /\.[0-9]+([eE][+-]?[0-9]+)?/,
        /0[xX][0-9a-fA-F]+/,
        'Infinity',
        'NaN',
      ),
    )),

    true: _ => 'true',

    false: _ => 'false',

    null: _ => 'null',

    // A name with no quotes, as a key of JSON5. The rule comes after the
    // rules of true, false and null, because the first rule wins when two
    // tokens match the same text.
    identifier: _ => /[A-Za-z_$][A-Za-z0-9_$]*/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
