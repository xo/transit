/**
 * @file A small grammar of fish
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// documentation of the language of fish. It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It does not read the structure of if, while, for, switch and function. A
// script is a list of commands, with a newline, ;, |, &, && or || between
// two of them. A command is a list of words: plain words, options such as
// -l, variables such as $PATH, strings, redirections and command
// substitutions in parentheses. The first word is the name of the command,
// and the highlight query finds the keywords, such as if and end, from that
// name. So a missing end does not stop the highlighting of the rest.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The characters that end a word.
const SPECIAL = '\\s;&|<>()"\'$\\\\';

module.exports = grammar({
  name: 'fish',

  extras: $ => [
    /[ \t\r\f]/,
    /\\\r?\n/,
    $.comment,
  ],

  rules: {
    program: $ => optional($._commands),

    // A list of commands and of separators.
    _commands: $ => choice(
      seq(repeat1($._separated), optional($.command)),
      $.command,
    ),

    _separated: $ => choice(
      $._separator,
      seq($.command, $._separator),
    ),

    _separator: _ => choice('\n', ';', '&', '|', '&&', '||', '&|'),

    command: $ => prec.right(seq(
      choice(field('name', $.word), $._argument),
      repeat(choice(field('argument', choice($.word, $._argument)), $.redirect)),
    )),

    _argument: $ => choice(
      $.option,
      $.variable,
      $.string,
      $.raw_string,
      $.number,
      $.command_substitution,
      $.brace_expansion,
      $.escape_sequence,
    ),

    // A plain word. It cannot start with #, because # starts a comment.
    word: _ => token(new RegExp(`[^${SPECIAL}#{}\\-]([^${SPECIAL}{}]|\\\\.)*|-`)),

    // An option, such as -l, --help or --name=value.
    option: _ => token(prec(1, /--?[A-Za-z0-9][^\s;&|<>()"'$\\{}]*/)),

    // A number, so that 1 and 2.5 have the color of a number.
    number: _ => token(prec(1, /[0-9]+(\.[0-9]+)?/)),

    // A variable, such as $PATH, $argv[1] or $$name.
    variable: $ => seq(
      /\$+[A-Za-z0-9_]+/,
      optional($.index),
    ),

    // The index of a list, as in $argv[1] or $argv[2..-1]. The [ has a
    // precedence above a word, which can hold [. The index is a word.
    index: $ => seq(
      token.immediate(prec(2, '[')),
      repeat(choice(
        alias(/[^\[\]\s$()"';|&<>]+/, $.word),
        $.variable,
        $.command_substitution,
      )),
      ']',
    ),

    // A string in double quotes, which expands the variables and $(...).
    string: $ => seq(
      '"',
      repeat(choice(
        alias(/([^"\\$]|\\[^"\\$\n])+/, $.string_content),
        alias(/\\["\\$\n]/, $.escape_sequence),
        $.variable,
        $.command_substitution,
        alias('$', $.string_content),
      )),
      '"',
    ),

    raw_string: _ => /'([^'\\]|\\.)*'/,

    // An escape out of quotes, such as \n or \x41.
    escape_sequence: _ => token(prec(1, /\\([abefnrtv$\\*?~%#(){}\[\]<>^&;|"' ]|x[0-9a-fA-F]{1,2}|u[0-9a-fA-F]{1,4}|[0-7]{1,3})/)),

    // A command substitution, (...) or $(...).
    command_substitution: $ => seq(
      choice('(', '$('),
      optional($._commands),
      ')',
    ),

    // A brace expansion, such as {a,b}.
    brace_expansion: $ => seq(
      '{',
      repeat(choice($.word, $.variable, $.string, $.raw_string, $.number, ',')),
      '}',
    ),

    // A redirection, such as > file, 2>&1 or < input. The operator has a
    // precedence above the number, so that 2> is one token.
    redirect: $ => prec.right(seq(
      field('operator', alias(token(prec(2, /[0-9]*(>>?|<|>\?|&>>?|>&[0-9-])/)), $.operator)),
      optional(field('target', choice($.word, $._argument))),
    )),

    comment: _ => token(prec(-1, /#[^\n]*/)),
  },
});
