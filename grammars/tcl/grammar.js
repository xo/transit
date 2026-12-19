/**
 * @file A small grammar of Tcl
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// manual page Tcl(n), which gives the rules of the language, and the manual
// pages of its commands. It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// A script is a list of commands, with a newline or ; between two of them.
// A command is a list of words: plain words, variables such as $x,
// strings in double quotes, command substitutions in brackets and words in
// braces. The first word is the name of the command, and the highlight
// query finds the keywords, such as proc and if, from that name.
//
// Tcl does not read the text in braces. Most often it is a script or an
// expression, such as the body of proc or the condition of if, so the
// grammar reads the text in braces as a script. A list in braces, such as
// the parameters of proc, is a script of one command too.
//
// A comment starts with # where a command can start. A plain word after
// the name of a command can start with #.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'tcl',

  extras: _ => [
    /[ \t\r\f]/,
    /\\\r?\n/,
  ],

  word: $ => $.word,

  rules: {
    source_file: $ => optional($._commands),

    // A list of commands, of comments and of separators.
    _commands: $ => choice(
      seq(repeat1($._separated), optional($.command)),
      $.command,
    ),

    _separated: $ => choice(
      $._separator,
      $.comment,
      seq($.command, $._separator),
    ),

    _separator: _ => choice('\n', ';'),

    command: $ => prec.right(seq(
      choice(field('name', choice($.word, $.keyword)), $._part),
      repeat(choice(alias($._argument_word, $.word), $._part)),
    )),

    // The name proc is a node keyword, which holds an anonymous node proc,
    // so that a query can find the name of a procedure and its parameters
    // from their place.
    keyword: _ => 'proc',

    _part: $ => choice(
      $.variable,
      $.number,
      $.string,
      $.braced_word,
      $.command_substitution,
      $.escape_sequence,
      $.expand,
    ),

    // A plain word. It cannot start with #, because # starts a comment
    // there, and it cannot start with a digit, because a number is a node
    // of its own.
    word: _ => token(/([^\s;\[\]{}"$\\#0-9]|\\.)([^\s;\[\]{}"$\\]|\\.)*/),

    // A plain word after the name of a command, which can start with #.
    _argument_word: _ => token(/([^\s;\[\]{}"$\\0-9]|\\.)([^\s;\[\]{}"$\\]|\\.)*/),

    number: _ => token(choice(
      /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?/,
      /0[xX][0-9a-fA-F]+/,
      /0[oO][0-7]+/,
      /0[bB][01]+/,
    )),

    // A variable, such as $x, $::env(HOME), $a($i) or ${name with spaces}.
    variable: $ => choice(
      seq(
        /\$(::)?[A-Za-z0-9_]+(::[A-Za-z0-9_]+)*/,
        optional($.index),
      ),
      /\$\{[^}]*\}/,
    ),

    // The index of an array, as in $a(key) or $a($i). The ( has a precedence
    // above a word, which can hold (.
    index: $ => seq(
      token.immediate(prec(2, '(')),
      repeat(choice(
        alias(token.immediate(/[^\s()$\[\]\\]+/), $.word),
        $.variable,
        $.command_substitution,
      )),
      ')',
    ),

    string: $ => seq(
      '"',
      repeat(choice(
        alias(token.immediate(prec(1, /[^"\\$\[]+/)), $.string_content),
        $.escape_sequence,
        $.variable,
        $.command_substitution,
        alias(token.immediate('$'), $.string_content),
      )),
      '"',
    ),

    escape_sequence: _ => token(prec(1, /\\([abfnrtv\\"\[\]{}$; ]|x[0-9a-fA-F]{1,2}|u[0-9a-fA-F]{1,4}|[0-7]{1,3})/)),

    // A word in braces, which the grammar reads as a script.
    braced_word: $ => seq('{', optional($._commands), '}'),

    command_substitution: $ => seq('[', optional($._commands), ']'),

    // The prefix {*} that expands a list into words.
    expand: _ => '{*}',

    comment: _ => token(prec(-1, /#[^\n]*/)),
  },
});
