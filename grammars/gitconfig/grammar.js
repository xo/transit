/**
 * @file A small grammar of the configuration files of Git
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// section "Configuration file" of the manual page git-config. It copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line holds a section header, a variable or a comment
// that starts with # or ;. A section header is a name in brackets, such as
// [core], with a subsection in quotes if it has one, such as
// [remote "origin"]. The old form [branch.main] is a name with a dot.
//
// A variable is a name and, if the line has one, = and a value. A value holds
// strings in double quotes, escape sequences, booleans, integers and other
// text. A # or ; outside of a string starts a comment. A backslash at the end
// of a line goes on to the next line.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'gitconfig',

  extras: _ => [
    /[ \t\r\f]/,
    /\\\r?\n/,
  ],

  rules: {
    // A line ends at a newline or at the end of the input.
    config: $ => seq(
      repeat(choice($._newline, seq($._line, $._newline))),
      optional($._line),
    ),

    _line: $ => choice(
      seq($.section_header, optional($.comment)),
      seq($.variable, optional($.comment)),
      $.comment,
    ),

    section_header: $ => seq(
      '[',
      $.section_name,
      optional($.subsection_name),
      ']',
    ),

    section_name: _ => /[A-Za-z0-9.-]+/,

    // A subsection in double quotes, such as "origin". A backslash escapes
    // the character after it.
    subsection_name: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\r\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    variable: $ => seq(
      $.name,
      optional(seq('=', optional($.value))),
    ),

    name: _ => /[A-Za-z][A-Za-z0-9-]*/,

    value: $ => repeat1(choice(
      $.string,
      $.escape_sequence,
      $.boolean,
      $.integer,
      $._text,
    )),

    // A string in double quotes. A backslash escapes the character after
    // it, and # and ; in it are not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\r\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token(prec(1, /\\[^\r\n]/)),

    // A boolean in any case.
    boolean: _ => token(prec(1, choice(
      /[Tt][Rr][Uu][Ee]/,
      /[Ff][Aa][Ll][Ss][Ee]/,
      /[Yy][Ee][Ss]/,
      /[Nn][Oo]/,
      /[Oo][Nn]/,
      /[Oo][Ff][Ff]/,
    ))),

    // An integer, with the suffix k, m or g if it has one.
    integer: _ => token(prec(1, /[+-]?[0-9]+[kKmMgG]?/)),

    _text: _ => /[^\s"\\;#]+/,

    comment: _ => /[#;][^\r\n]*/,

    _newline: _ => /\r?\n/,
  },
});
