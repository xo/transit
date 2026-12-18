/**
 * @file A small grammar of dotenv files
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// forms that the dotenv libraries of Node.js, Python, Ruby and Go accept. It
// copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line holds a variable or a comment that starts with
// #. A variable is a name, =, and a value, with export before it if the line
// has one.
//
// A value is a string in single quotes, a string in double quotes or text
// with no quotes. A string in double quotes can go on to more lines. A string
// in double quotes and text with no quotes hold the escape sequences and the
// expansions, such as $HOME and ${HOME:-/root}. A string in single quotes
// holds neither. A # after a space starts a comment.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'dotenv',

  extras: _ => [
    /[ \t\r\f]/,
  ],

  word: $ => $.name,

  rules: {
    // A line ends at a newline or at the end of the input.
    source_file: $ => seq(
      repeat(choice($._newline, seq($._line, $._newline))),
      optional($._line),
    ),

    _line: $ => choice(
      seq($.variable, optional($.comment)),
      $.comment,
    ),

    variable: $ => seq(
      optional(alias('export', $.keyword)),
      $.name,
      '=',
      optional($.value),
    ),

    name: _ => /[A-Za-z_][A-Za-z0-9_.-]*/,

    value: $ => repeat1(choice(
      $.raw_string,
      $.string,
      $.expansion,
      $.escape_sequence,
      $._text,
    )),

    // A string in single quotes, with no escape sequence and no expansion.
    raw_string: _ => /'[^']*'/,

    // A string in double quotes. It can go on to more lines.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\$]+/)),
        alias($._string_expansion, $.expansion),
        alias($._string_escape, $.escape_sequence),
        token.immediate('$'),
      )),
      token.immediate('"'),
    ),

    // An expansion, such as $HOME, ${HOME} or ${HOME:-/root}.
    expansion: _ => token(choice(
      /\$[A-Za-z_][A-Za-z0-9_]*/,
      /\$\{[^}\r\n]*\}/,
    )),

    _string_expansion: _ => token.immediate(prec(1, choice(
      /\$[A-Za-z_][A-Za-z0-9_]*/,
      /\$\{[^}\r\n]*\}/,
    ))),

    escape_sequence: _ => /\\[^\r\n]/,

    _string_escape: _ => token.immediate(/\\[\s\S]/),

    // Text with no quotes. It cannot start with #, so a # after a space
    // starts a comment, but a # inside the text is part of it.
    _text: _ => /[^\s#'"$\\][^\s'"$\\]*|\$/,

    comment: _ => /#[^\r\n]*/,

    _newline: _ => /\r?\n/,
  },
});
