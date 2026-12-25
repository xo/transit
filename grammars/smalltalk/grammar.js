/**
 * @file A small grammar of Smalltalk
 * @license MIT
 */

// xo writes this grammar from the ANSI draft of Smalltalk and the documents
// of Pharo, Squeak and GNU Smalltalk, for the code blocks of Markdown (D145).
// It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It does
// not read the form of each message and method. A source file is a list of
// items: names, the parts of a selector, literals, operators and groups in
// parentheses, brackets or braces. A period, a semicolon and a comma are
// items. The highlight query finds a message and the header of a method from
// the order of the items.
//
// So one grammar reads an expression, a method with no class, the syntax of
// GNU Smalltalk with a class body in brackets, the Tonel format of Pharo and
// the chunk format of a .st file. In the chunk format, a ! ends each chunk,
// and it is a node bang. A !! in a string or a comment is part of its text.
//
// A part of a selector, such as at: or ifTrue:, is a node keyword. A name
// that starts with a capital letter, such as OrderedCollection, is a node
// global. The declaration of local variables, as in | a b |, is a list of
// names between two operators |, because the grammar cannot tell it from the
// message | in a flat list of items.
//
// The grammar needs no external scanner. A comment is in double quotes and a
// string is in single quotes. A doubled quote stands for a quote.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'smalltalk',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat($._item),

    _item: $ => choice(
      $.keyword,
      $.assignment,
      $.identifier,
      $.global,
      $.pseudo_variable,
      $.boolean,
      $.nil,
      $.block_parameter,
      $.symbol,
      $.string,
      $.character,
      $.number,
      $.operator,
      $.return,
      $.bang,
      '.',
      ';',
      ':',
      $.list,
      $.block,
      $.array,
      $.literal_array,
      $.byte_array,
    ),

    // An expression in parentheses.
    list: $ => seq('(', repeat($._item), ')'),

    // A block, as in [:x | x + 1], or the body of a class or a method.
    block: $ => seq('[', repeat($._item), ']'),

    // An array of expressions, as in {1. x + 1}, or the metadata of Tonel.
    array: $ => seq('{', repeat($._item), '}'),

    // A literal array, as in #(1 $a #b), a constant expression of Dolphin, as
    // in ##(1 + 2), or a binding of VisualWorks, as in #{Core.Object}.
    literal_array: $ => choice(
      seq(choice('#(', '##('), repeat($._item), ')'),
      seq('#{', repeat($._item), '}'),
    ),

    // A byte array, as in #[1 2 255].
    byte_array: $ => seq('#[', repeat($._item), ']'),

    // A part of a selector, such as at: or put:.
    keyword: _ => /[\p{L}_][\p{L}0-9_]*:/,

    // An assignment is := or, in an old source, an arrow.
    assignment: $ => choice(
      // A name with := right after it. The token wins over a keyword, so that
      // x:=1 does not read as the message x: with the argument =1.
      alias(/[\p{L}_][\p{L}0-9_]*:=/, $.target),
      ':=',
      '←',
    ),

    // The word return means the caret of a method, as in ^x.
    return: _ => choice('^', '↑'),

    // The end of a chunk.
    bang: _ => '!',

    pseudo_variable: _ => choice('self', 'super', 'thisContext', 'thisProcess'),

    boolean: _ => choice('true', 'false'),

    nil: _ => 'nil',

    // A parameter of a block, as in :x.
    block_parameter: _ => /:[ \t]*[\p{L}_][\p{L}0-9_]*/,

    // A symbol, as in #foo, #at:put:, #+ or #'a b'.
    symbol: _ => token(choice(
      /##?[\p{L}_][\p{L}0-9_:]*/,
      /##?:[\p{L}_][\p{L}0-9_:]*/,
      /##?'([^']|'')*'/,
      /#[+\-*\/\\~<>=@%|&?,]+/,
    )),

    // A string in single quotes, which can span lines.
    string: _ => /'([^']|'')*'/,

    // A character, as in $a or $ for a space.
    character: _ => /\$[\s\S]/,

    // An integer, a number in a radix such as 16rFF, a floating-point number
    // or a scaled decimal such as 3.14s2.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9]+)?([edq][+-]?[0-9]+)?(s[0-9]*)?/,
      /[0-9]+r-?[0-9A-Z]+(\.[0-9A-Z]+)?(e[+-]?[0-9]+)?/,
    )),

    // A message with an operator, such as + or ->.
    operator: _ => choice('|', '<', '>', '>>', ',', /[+\-*\/\\~<>=@%|&?,]+/),

    // A class or another global name, which starts with a capital letter.
    global: _ => /\p{Lu}[\p{L}0-9_]*/,

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[\p{L}_][\p{L}0-9_]*/,

    // A comment in double quotes, or a #! line of GNU Smalltalk.
    comment: _ => token(choice(
      /"[^"]*"/,
      /#![^\n]*/,
    )),
  },
});
