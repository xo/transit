/**
 * @file A small grammar of the configuration files of nginx
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// documentation of nginx. It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A file
// is a list of directives. A directive is a name and its arguments, and it
// ends with ; or with a block in braces, which holds more directives. The
// grammar does not know the names of the directives, so it reads each one in
// the same way. The first word of a line in a block such as map or types is
// the name of a directive too.
//
// An argument is a string in single or double quotes, a variable such as
// $host or ${host}, a number such as 80, 10m or 30s, an operator such as =
// or ^~, a regular expression after ~ or ~*, a parenthesis, or other text,
// such as a path or a URL. A variable inside a string is a node, but a
// variable inside other text, such as /var/www/$host/, makes the text three
// arguments. A regular expression with no ~ before it, such as the first
// argument of rewrite, is text.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The characters that text cannot hold. A $ can come in text when no name
// and no space comes after it. A $ at the end of text is text of its own.
//
// Where two tokens match the same characters, the lexer takes the longest
// match, and then the token that comes first in the rules. So text comes
// last, and a number such as 80 is a number, but 127.0.0.1:80 is text.
const NOT_TEXT = '\\s;{}"\'$()\\\\';

// One character of text, or an escape sequence.
const TEXT_CHAR = `([^${NOT_TEXT}]|\\\\[^\\r\\n]|\\$[^\\sA-Za-z0-9_{;}()"'])`;

// The first character of text. It cannot be #, which starts a comment.
const TEXT_FIRST = `([^${NOT_TEXT}#]|\\\\[^\\r\\n]|\\$[^\\sA-Za-z0-9_{;}()"'])`;

module.exports = grammar({
  name: 'nginx',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  rules: {
    config: $ => repeat($._statement),

    _statement: $ => choice($.directive, $.block),

    directive: $ => seq(
      $._name,
      repeat($._argument),
      ';',
    ),

    block: $ => seq(
      $._name,
      repeat($._argument),
      '{',
      repeat($._statement),
      '}',
    ),

    // The name of a directive. In a block such as map, the first word of a
    // line is a value, so a name can also be an argument.
    _name: $ => choice(
      field('name', $.directive_name),
      $._argument,
    ),

    directive_name: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    _argument: $ => choice(
      $.string,
      $.variable,
      $.number,
      $.operator,
      $.regex_match,
      '(',
      ')',
      $.text,
    ),

    // A string in double or single quotes, with escape sequences and
    // variables.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\$]+/)),
          alias($._string_escape, $.escape_sequence),
          alias($._string_variable, $.variable),
          token.immediate('$'),
        )),
        token.immediate('"'),
      ),
      seq(
        '\'',
        repeat(choice(
          token.immediate(prec(1, /[^'\\$]+/)),
          alias($._string_escape, $.escape_sequence),
          alias($._string_variable, $.variable),
          token.immediate('$'),
        )),
        token.immediate('\''),
      ),
    ),

    _string_escape: _ => token.immediate(/\\[\s\S]/),

    // A variable, such as $host, $1 or ${host}.
    variable: _ => token(choice(
      /\$[A-Za-z_][A-Za-z0-9_]*/,
      /\$[0-9]+/,
      /\$\{[A-Za-z_][A-Za-z0-9_]*\}/,
    )),

    _string_variable: _ => token.immediate(prec(1, choice(
      /\$[A-Za-z_][A-Za-z0-9_]*/,
      /\$[0-9]+/,
      /\$\{[A-Za-z_][A-Za-z0-9_]*\}/,
    ))),

    // A number, with the suffix of a size or of a time if it has one, such
    // as 10m, 1g, 500ms or 30s.
    number: _ => /[0-9]+(\.[0-9]+)?(ms|[kKmMgGsShdwy])?/,

    // An operator of location or of if.
    operator: _ => token(choice('=', '!=', '^~', '-f', '!-f', '-d', '!-d',
      '-e', '!-e', '-x', '!-x')),

    // A regular expression after ~ or ~*, such as the regular expression of
    // location ~* \.(gif|jpg)$.
    regex_match: $ => seq(
      alias(token(choice('~', '~*', '!~', '!~*')), $.operator),
      choice($.string, $.regex),
    ),

    // A regular expression can hold parentheses, but it cannot end with ),
    // so that the ) that closes the condition of if is not part of it.
    regex: _ => /[^\s;{"']([^\s;{]*[^\s;{)])?/,

    text: _ => token(choice(
      new RegExp(`${TEXT_FIRST}${TEXT_CHAR}*`),
      '$',
    )),

    comment: _ => /#[^\r\n]*/,
  },
});
