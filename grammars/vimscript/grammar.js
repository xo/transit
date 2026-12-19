/**
 * @file A small grammar of Vim script
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// reference manual of Vim, eval.txt and cmdline.txt. It copies no grammar of
// another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It does not read the form of each command. A script is a list of
// commands, with a newline or | between two of them. A command is an
// optional range, such as % or 1,5, the name of the command, such as let or
// nnoremap, an optional !, and a list of items: names, variables, calls,
// literals, keys such as <CR>, operators and groups in parentheses,
// brackets or braces. The highlight query finds a keyword from the name of
// the command, so an abbreviation such as endf counts too. The name of a
// command that defines a function, such as function or fu, is a node
// keyword, so that the query can find the name of the function and its
// parameters from their place.
//
// A comment starts with " where a command can start. After the name of a
// command, " starts a string when the string closes on the same line, and
// a comment when it does not. A line that starts with \ continues the line
// before it.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The names of the commands that define a function, with their
// abbreviations.
const FUNCTION = [
  'fu', 'fun', 'func', 'funct', 'functi', 'functio', 'function', 'def',
];

module.exports = grammar({
  name: 'vimscript',

  extras: _ => [
    /[ \t\r\f]/,
    /\r?\n[ \t]*\\/,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => optional($._commands),

    // A list of commands and of separators.
    _commands: $ => choice(
      seq(repeat1($._separated), optional($.command)),
      $.command,
    ),

    _separated: $ => choice(
      $._separator,
      $.comment,
      seq($.command, $._separator),
    ),

    _separator: _ => choice('\n', '|'),

    command: $ => prec.right(seq(
      optional(/:+/),
      optional($.range),
      field('name', choice(alias($.identifier, $.command_name), $.keyword)),
      optional(token.immediate('!')),
      repeat($._item),
      optional($.comment),
    )),

    // The lines of a command, such as %, 1,5, . or '<,'>.
    range: _ => /([%.$]|[0-9]+|'[a-zA-Z<>])([,;+-]+([.$]|[0-9]+|'[a-zA-Z<>])?)*/,

    // The name of a command that defines a function, with each
    // abbreviation of it. It is a node keyword, which holds an anonymous
    // node with the name, so that a query can find a function from its
    // place.
    keyword: _ => choice(...FUNCTION),

    _item: $ => choice(
      $.identifier,
      $.scoped_identifier,
      $.option,
      $.register,
      $.environment_variable,
      $.call,
      $.string,
      $.literal_string,
      $.number,
      $.key,
      $.operator,
      ',',
      ':',
      $.list,
      $.dictionary,
      $.parenthesized,
    ),

    // A group in parentheses.
    parenthesized: $ => seq('(', repeat($._item), ')'),

    // A list in brackets, such as [1, 2], or an index, such as x[0].
    list: $ => seq('[', repeat($._item), ']'),

    // A dictionary in braces, such as {'a': 1}, or a lambda, such as
    // {x -> x * 2}.
    dictionary: $ => seq('{', repeat($._item), '}'),

    call: $ => seq(
      field('name', choice($.identifier, $.scoped_identifier)),
      token.immediate('('),
      repeat($._item),
      ')',
    ),

    // A name, or the name of an autoload function, as in foo#bar.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_#]*/,

    // A name with a scope, such as g:name, s:Func, a:000 or v:true.
    scoped_identifier: _ => /[bgwtslav]:[A-Za-z0-9_#]+/,

    // An option, such as &tabstop or &l:shiftwidth.
    option: _ => /&([lg]:)?[a-z]+/,

    // A register, such as @a or @+.
    register: _ => /@[A-Za-z0-9@:*+\-\/.%#=]/,

    environment_variable: _ => /\$[A-Za-z_][A-Za-z0-9_]*/,

    // A string in double quotes, which must close on the same line. It has
    // a precedence above the comment, which can be as long.
    string: _ => token(prec(1, /"([^"\\\n]|\\.)*"/)),

    // A string in single quotes. Two quotes are a quote in it.
    literal_string: _ => /'([^'\n]|'')*'/,

    // An integer in base 10, 16, 8 or 2, or a floating-point number.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]+([eE][+-]?[0-9]+)?)?/,
      /0[xX][0-9a-fA-F]+/,
      /0[oO]?[0-7]+/,
      /0[bB][01]+/,
    )),

    // A key in a mapping, such as <CR>, <silent> or <leader>.
    key: _ => /<[A-Za-z][A-Za-z0-9_-]*>/,

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '.', '..', '!', '?', '=', '+=', '-=', '*=',
      '/=', '%=', '.=', '..=', '->', '&&', '||', '<', '>', '<=', '>=',
      /(==|!=|>|>=|<|<=|=~|!~|is|isnot)[#?]/, '==', '!=', '=~', '!~',
    )),

    // A comment, " to the end of the line.
    comment: _ => /"[^\n]*/,
  },
});
