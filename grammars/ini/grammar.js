/**
 * @file A small grammar of INI files
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145). It copies no
// grammar of another project. INI has no one specification, so the grammar
// reads the forms that most programs accept, also the files of Java
// properties.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line holds a section header such as [name], a
// setting, or a comment that starts with ; or #. A setting is a key and, if
// the line has one, = or : and a value. A line with only a key, such as a
// name in a hosts file, is a setting with no value.
//
// A value is a string in quotes or the text up to the end of the line. A
// comment can come after a string, but the text of a value holds any ; or #
// in it, because programs do not agree on a comment after a value. The highlight query finds a number or a boolean from the text
// of a value.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'ini',

  extras: _ => [
    /[ \t\r\f]/,
  ],

  rules: {
    // A line ends at a newline or at the end of the input.
    document: $ => seq(
      repeat(choice($._newline, seq($._line, $._newline))),
      optional($._line),
    ),

    _line: $ => choice($.section_header, $.setting, $.comment),

    // A section header, such as [database] or [section "name"].
    section_header: $ => seq(
      '[',
      optional($.section_name),
      ']',
    ),

    section_name: _ => /[^\[\]\r\n]+/,

    setting: $ => seq(
      $.key,
      optional(seq(
        choice('=', ':'),
        optional($.value),
        optional($.comment),
      )),
    ),

    // A key ends before = or :. It can hold a space, but not at its end.
    key: _ => /[^\s\[;#=:]([^\r\n=:]*[^\s=:])?/,

    value: $ => choice(
      $.string,
      $._text,
    ),

    // A string in double or single quotes. A backslash escapes the
    // character after it.
    string: _ => token(choice(
      /"([^"\\\r\n]|\\.)*"/,
      /'([^'\\\r\n]|\\.)*'/,
    )),

    // The text of a value, up to the end of the line. It cannot start with
    // ; or #, so a comment after = is a comment. It cannot start with a
    // quote, so a string in quotes is a string.
    _text: _ => /[^\s;#"']([^\r\n]*[^\s])?/,

    comment: _ => /[;#][^\r\n]*/,

    _newline: _ => /\r?\n/,
  },
});
