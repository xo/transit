/**
 * @file A small grammar of ignore files, such as .gitignore
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// manual page gitignore of Git. It copies no grammar of another project. The
// same form serves .dockerignore, .npmignore and the other ignore files of
// Linguist.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line holds a pattern or a comment. A comment is a
// line that starts with #. A pattern can start with ! to negate it. It holds
// the separator /, the wildcards *, ** and ?, a bracket expression such as
// [a-z], escape sequences such as \# and \!, and other text. A space is part
// of the text, so the grammar has no extras.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'gitignore',

  extras: _ => [],

  rules: {
    // A line ends at a newline or at the end of the input.
    document: $ => seq(
      repeat(choice($._newline, seq($._line, $._newline))),
      optional($._line),
    ),

    _line: $ => choice($.pattern, $.comment),

    pattern: $ => choice(
      seq(alias('!', $.negation), repeat($._piece)),
      seq($._first_piece, repeat($._piece)),
    ),

    // The first piece of a pattern. Its text cannot start with ! or #.
    _first_piece: $ => choice(
      '/',
      $.wildcard,
      $.bracket_expression,
      $.escape_sequence,
      alias($._first_text, $.text),
    ),

    _piece: $ => choice(
      '/',
      $.wildcard,
      $.bracket_expression,
      $.escape_sequence,
      $.text,
    ),

    wildcard: _ => choice('**', '*', '?'),

    // A bracket expression, such as [abc], [a-z] or [!0-9].
    bracket_expression: _ => /\[[!^]?\]?[^\]\r\n]*\]/,

    escape_sequence: _ => /\\[^\r\n]/,

    // A [ with no ] after it is text.
    _first_text: _ => /[^\r\n\/*?\[\\!#][^\r\n\/*?\[\\]*|\[/,

    text: _ => /[^\r\n\/*?\[\\]+|\[/,

    comment: _ => /#[^\r\n]*/,

    _newline: _ => /\r?\n/,
  },
});
