/**
 * @file A small grammar of Nushell
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// book of Nushell. It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It does not read the form of each command. A script is a list of
// commands, with a newline, ;, | or a redirection such as o> between two of
// them. A command is a list of items: words, flags such as --long, keys
// such as name:, variables such as $x, members such as .name, literals,
// operators and groups. A group in parentheses, brackets or braces holds a
// list of commands too, so a block, a closure, a list and a record are
// groups. The first word of a command is its name, and the highlight query
// finds the keywords, such as let and if, from that name and from the place
// of a word. The words def and extern are a node keyword, in any place.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'nushell',

  extras: $ => [
    /[ \t\r\f]/,
    $.comment,
  ],

  word: $ => $.word,

  rules: {
    // A code block of Markdown often holds a part of a script, so a
    // closing parenthesis, bracket or brace with no opening one is not an
    // error at the top of the script.
    source_file: $ => seq(
      optional($._commands),
      repeat(seq(choice(')', ']', '}'), optional($._commands))),
    ),

    // A list of commands and of separators.
    _commands: $ => choice(
      seq(repeat1($._separated), optional($.command)),
      $.command,
    ),

    _separated: $ => choice(
      $._separator,
      seq($.command, $._separator),
    ),

    _separator: $ => choice('\n', ';', '|', $.redirection),

    command: $ => prec.right(seq(
      choice(field('name', $.word), $._item),
      repeat(choice($.word, $._item)),
    )),

    _item: $ => choice(
      $.keyword,
      $.flag,
      $.key,
      $.variable,
      $.member,
      $.number,
      $.string,
      $.raw_string,
      $.backtick_string,
      $.interpolation,
      $.path,
      $.operator,
      $.parenthesized,
      $.list,
      $.block,
      ',',
      ':',
    ),

    // The words that define a command. Each one is a node keyword, which
    // holds an anonymous node with the word, so that a query can find the
    // name of the command and its parameters from their place, also after
    // export.
    keyword: _ => choice('def', 'extern'),

    // A word, such as a command, a subcommand, an argument with no quotes
    // such as data.json, or an operator with a name, such as and or
    // starts-with.
    word: _ => /[A-Za-z_][A-Za-z0-9_\-?!.]*/,

    // A flag, such as --long or -s.
    flag: _ => token(prec(1, /--?[A-Za-z][A-Za-z0-9_-]*/)),

    // A key of a record, or a parameter with its type, as in name: string.
    key: _ => token(prec(1, /[A-Za-z_][A-Za-z0-9_-]*:/)),

    // A variable, such as $x, $env or $in.
    variable: _ => /\$[A-Za-z_][A-Za-z0-9_-]*/,

    // A member of a cell path, such as .name, .0 or .name?.
    member: _ => token.immediate(/\.[A-Za-z0-9_][A-Za-z0-9_-]*\??/),

    // A number, with a unit such as kb or sec, or a number in base 16, 8
    // or 2.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9]+)?([A-Za-z]+)?/,
      /0x[0-9a-fA-F_]+/,
      /0o[0-7_]+/,
      /0b[01_]+/,
    )),

    // A string in double quotes, with escapes such as \n.
    string: $ => seq(
      '"',
      repeat(choice(
        alias(/[^"\\]+/, $.string_content),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(/\\(["\\\/bfnrt'(){}]|u\{[0-9a-fA-F]+\})/),

    raw_string: _ => token(choice(
      /'[^']*'/,
      /r#'([^']|'[^#])*'#/,
      /r##'([^']|'[^#]|'#[^#])*'##/,
    )),

    backtick_string: _ => /`[^`]*`/,

    // A string with expressions in parentheses, as in $"hello (name)".
    interpolation: $ => choice(
      seq(
        '$"',
        repeat(choice(
          alias(/[^"\\(]+/, $.string_content),
          $.escape_sequence,
          $.parenthesized,
        )),
        token.immediate('"'),
      ),
      seq(
        '$\'',
        repeat(choice(
          alias(/[^'(]+/, $.string_content),
          $.parenthesized,
        )),
        token.immediate('\''),
      ),
    ),

    // A path with no quotes, such as ./build.nu, ../src or ~/bin.
    path: _ => /(\.\.?|~)\/[^\s|;(){}\[\],"'`]*|~/,

    operator: _ => token(choice(
      '=', '+=', '-=', '*=', '/=', '++=', '==', '!=', '<', '>', '<=', '>=',
      '=~', '!~', '+', '-', '*', '/', '//', '**', '++', '..', '..<', '..=',
      '=>', '!', '?', '...',
    )),

    // A redirection of the output or of the errors, such as o> or e>|.
    redirection: _ => token(choice(
      /(o|out|e|err|o\+e|out\+err|e\+o|err\+out)>>?/,
      /(e|err|o\+e|out\+err)>\|/,
    )),

    parenthesized: $ => seq('(', optional($._commands), ')'),

    // A list or the parameters of a command, in brackets.
    list: $ => seq('[', optional($._commands), ']'),

    // A block, a closure such as {|x| $x * 2}, or a record such as
    // {name: "a"}.
    block: $ => seq('{', optional($._commands), '}'),

    comment: _ => token(prec(-1, /#[^\n]*/)),
  },
});
