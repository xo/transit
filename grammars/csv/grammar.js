/**
 * @file A small grammar of CSV and TSV
 * @license MIT
 */

// xo writes this grammar from RFC 4180, for the code blocks of Markdown
// (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// document is a list of lines. A line is a row or a comment. A row is a
// list of nodes field, and a field holds a value and the separator after
// it. A field can hold only a separator, so that an empty field has a node
// too, and the node of each column is the same child of each row. The last
// field of a row has no separator. An empty field at the end of a row has
// no node.
//
// The comma and the tab both separate the fields, so the grammar reads CSV
// and TSV. A tab-separated row that holds a comma has a field more than it
// should.
//
// A value is a quoted string, a number, a boolean or text. A quoted string
// can hold a line break, and "" in it is one quote. A value that does not
// start with a quote can hold a quote. A line that starts with # is a
// comment, as many readers of CSV allow.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'csv',

  extras: _ => [],

  rules: {
    document: $ => seq(
      optional($._line),
      repeat(seq($._newline, optional($._line))),
    ),

    _line: $ => choice($.row, $.comment),

    row: $ => repeat1($.field),

    // A value, a value and a separator, or a separator alone. A value takes
    // the separator after it.
    field: $ => prec.right(choice(
      seq(optional($._value), $._separator),
      $._value,
    )),

    _separator: _ => choice(',', '\t'),

    _value: $ => choice(
      $.string,
      $.number,
      $.boolean,
      $.text,
    ),

    // A quoted string. It can hold a line break, and "" is one quote.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(/[^"]+/),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate('""'),

    // A number, with spaces around it. When a number and text match the
    // same characters, the rule that comes first wins, so number and
    // boolean come before text.
    number: _ => /[ ]*[+-]?([0-9]+(\.[0-9]*)?|\.[0-9]+)([eE][+-]?[0-9]+)?[ ]*/,

    // A boolean in any case, with spaces around it.
    boolean: _ => /[ ]*([tT][rR][uU][eE]|[fF][aA][lL][sS][eE])[ ]*/,

    // The text of a field that does not start with a quote.
    text: _ => /[^,\t\r\n"][^,\t\r\n]*/,

    comment: _ => token(prec(2, /#[^\r\n]*/)),

    _newline: _ => /\r?\n/,
  },
});
