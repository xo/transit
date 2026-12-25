/**
 * @file A small grammar of Java properties files
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// documentation of java.util.Properties. It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It reads one line at a time. A line holds a property or a comment that
// starts with # or !. A property is a key, a separator and a value. The
// separator is =, : or white space. A key with no value is a property too.
//
// A key ends at the first =, : or white space that has no backslash before
// it. A value goes on to the end of the line. A # or a ! in a value is
// text. A backslash at the end of a line goes on to the next line, in a key
// or in a value.
//
// A placeholder, such as ${user.home} or ${port:8080}, is not part of the
// format. Many programs, such as Spring and Ant, replace it in a value, so
// the grammar has a node for it.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const ESCAPE = /\\(u[0-9a-fA-F]{4}|[^\r\n])/;

module.exports = grammar({
  name: 'properties',

  extras: $ => [
    /[ \t\r\f]/,
    $.line_continuation,
  ],

  rules: {
    // A line ends at a newline or at the end of the input.
    document: $ => seq(
      repeat(choice($._newline, seq($._line, $._newline))),
      optional($._line),
    ),

    _line: $ => choice($.property, $.comment),

    // The format allows an empty key, as in = value.
    property: $ => choice(
      seq(
        $.key,
        optional(choice(
          seq($._separator, optional($.value)),
          $.value,
        )),
      ),
      seq($._separator, optional($.value)),
    ),

    // The precedence is above the text of a value, so that = after a key is
    // never the start of the value.
    _separator: _ => choice(token(prec(1, '=')), token(prec(1, ':'))),

    // The parts of a key have no space between them. A part has a
    // precedence over the text of a value, so that the text after an
    // escape sequence stays in the key.
    key: $ => seq(
      choice(
        $._key_start,
        $.escape_sequence,
      ),
      repeat(choice(
        $._key_text,
        alias($._key_escape, $.escape_sequence),
        alias($._key_continuation, $.line_continuation),
      )),
    ),

    _key_start: _ => /[^\s=:\\#!][^\s=:\\]*/,

    _key_text: _ => token.immediate(prec(1, /[^\s=:\\]+/)),

    _key_escape: _ => token.immediate(prec(1, ESCAPE)),

    // The white space at the start of the next line is not part of the key.
    _key_continuation: _ => token.immediate(prec(1, /\\\r?\n[ \t\f]*/)),

    value: $ => repeat1(choice(
      $._text,
      $.escape_sequence,
      $.placeholder,
    )),

    // The text of a value. A $ that does not start a placeholder is text.
    _text: _ => token(choice(
      /[^\s\\$][^\r\n\\$]*/,
      '$',
    )),

    // A placeholder can hold one more placeholder in its default value, as
    // in ${a:${b}}.
    placeholder: _ => /\$\{([^{}\r\n$]|\$\{[^{}\r\n]*\}|\$)*\}/,

    // An escape sequence, such as \t, \: or \u00e9.
    escape_sequence: _ => token(ESCAPE),

    // A backslash at the end of a line. The white space at the start of the
    // next line is not part of the key or the value.
    line_continuation: _ => /\\\r?\n/,

    comment: _ => /[#!][^\r\n]*/,

    _newline: _ => /\r?\n/,
  },
});
