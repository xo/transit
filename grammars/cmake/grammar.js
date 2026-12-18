/**
 * @file A small grammar of CMake
 * @license MIT
 */

// xo writes this grammar from the CMake language reference
// (cmake-language(7)), for the code blocks of Markdown (D145). It copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A file
// is a list of commands, each with a name and arguments in parentheses. It
// does not match if with endif, or function with endfunction. The highlight
// query finds these commands by their names, which have no case.
//
// An unquoted argument is a list of items: text, references to variables,
// generator expressions and escapes. The grammar does not join the items of
// one argument, so a highlighter sees the same colors.
//
// The grammar needs no external scanner. A bracket argument, such as [[a]]
// or [=[a]=], ends at the closing bracket with the same number of = signs.
// One token for each number of = signs from 0 to 3 does this. A bracket
// argument with more = signs is not a bracket argument, and its brackets are
// text. A bracket comment, such as #[[a]], works the same way.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The greatest number of = signs of a bracket argument.
const MAX_LEVEL = 3;

/**
 * Returns a regular expression for the text of a bracket argument with n =
 * signs, from the opening bracket to the closing bracket. The text holds no
 * closing bracket with n = signs. A ] followed by some = signs other than n
 * does not end it.
 *
 * @param {number} n
 */
function bracket(n) {
  const eq = '='.repeat(n);
  // The = signs after a ] that does not end the text: any number but n.
  const other = n === 0 ? '=+' : `(={0,${n - 1}}|={${n + 1},})`;
  return `\\[${eq}\\[([^\\]]|(\\]${other})+[^\\]=])*(\\]${other})*\\]${eq}\\]`;
}

/**
 * Returns a token for each level of a bracket, with a prefix such as #.
 *
 * @param {string} prefix
 */
function brackets(prefix) {
  const levels = [];
  for (let n = 0; n <= MAX_LEVEL; n++) {
    levels.push(new RegExp(prefix + bracket(n)));
  }
  return token(prec(1, choice(...levels)));
}

module.exports = grammar({
  name: 'cmake',

  extras: $ => [
    /\s/,
    $.bracket_comment,
    $.line_comment,
  ],

  rules: {
    source_file: $ => repeat($.command),

    command: $ => seq(
      field('name', $.identifier),
      '(',
      repeat($._argument),
      ')',
    ),

    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    _argument: $ => choice(
      $.unquoted_argument,
      $.quoted_argument,
      $.bracket_argument,
      $.variable_reference,
      $.generator_expression,
      $.escape_sequence,
      $.argument_list,
      ';',
      '$',
    ),

    // Arguments in parentheses inside the arguments of a command, as in
    // if((A OR B) AND C).
    argument_list: $ => seq('(', repeat($._argument), ')'),

    unquoted_argument: _ => /[^\s()#"\\$;]+/,

    // A quoted argument. Its text has a precedence above the comments, so
    // that # in a quoted argument is not a comment.
    quoted_argument: $ => seq(
      '"',
      repeat(choice(
        alias(token.immediate(prec(2, /[^"\\$]+/)), $.text),
        $.variable_reference,
        $.generator_expression,
        $.escape_sequence,
        token.immediate('$'),
      )),
      token.immediate('"'),
    ),

    bracket_argument: _ => brackets(''),

    escape_sequence: _ => token(prec(1, /\\(.|\r?\n)/)),

    // A reference to a variable, such as ${x}, ${a_${b}}, $ENV{PATH} or
    // $CACHE{x}.
    variable_reference: $ => seq(
      choice('${', '$ENV{', '$CACHE{'),
      repeat(choice(
        alias(token.immediate(prec(2, /[A-Za-z0-9_\/.+-]+/)), $.variable),
        $.variable_reference,
        $.escape_sequence,
      )),
      token.immediate('}'),
    ),

    // A generator expression, such as $<CONFIG:Debug> or
    // $<$<BOOL:${x}>:-Wall>. The first text is the name of the expression.
    generator_expression: $ => seq(
      '$<',
      repeat(choice(
        alias(token.immediate(prec(2, /[^$<>:,;"\\]+/)), $.text),
        $.variable_reference,
        $.generator_expression,
        $.quoted_argument,
        $.escape_sequence,
        token.immediate(':'),
        token.immediate(','),
        token.immediate(';'),
        token.immediate('$'),
      )),
      token.immediate('>'),
    ),

    bracket_comment: _ => brackets('#'),

    line_comment: _ => token(seq('#', /[^\r\n]*/)),
  },
});
