/**
 * @file A small grammar of Protocol Buffers
 * @license MIT
 */

// xo writes this grammar from the language specifications of proto2,
// proto3 and the editions of Protocol Buffers, for the code blocks of
// Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A file is a list of items:
// keywords, names, literals, operators, the punctuation and groups in
// parentheses, brackets, braces or angle brackets. A line break is white
// space. The highlight query finds the parts of a definition from the order
// of the items, such as the name after message, or the name of a field
// before =.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "message". The token identifier is the word
// of the grammar. A keyword is also a common name of a field, as in
// string message = 1. So the highlight query finds a keyword before = as
// the name of a field. The scalar types, such as int32 and string, and the
// words true, false, inf and nan are identifiers, and the highlight query
// finds them by their names.
//
// An identifier can hold dots, as in google.protobuf.Timestamp, and it can
// start with a dot, as in .pkg.Type or in (opt).field.
//
// A group in parentheses, brackets or angle brackets holds its items in
// nodes element, one for each part between two commas, so that an anchor
// of a query can find the first item of a part. A group in braces, such as
// the body of a message, holds its items with no element.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'edition', 'enum', 'extend', 'extensions', 'group', 'import', 'map', 'max',
  'message', 'oneof', 'option', 'optional', 'package', 'public', 'repeated',
  'required', 'reserved', 'returns', 'rpc', 'service', 'stream', 'syntax',
  'to', 'weak',
];

/**
 * Returns the elements of a group, with a comma between two of them. An
 * element can be empty.
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(optional($.element), repeat(seq(',', optional($.element))));
}

module.exports = grammar({
  name: 'protobuf',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.string,
      $.number,
      '=',
      '-',
      '+',
      ';',
      ':',
      $.list,
      $.array,
      $.block,
      $.type_arguments,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the type of a request, or the name of
    // a custom option.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets: the options of a field, or a list in the value of
    // an option.
    array: $ => seq('[', elements($), ']'),

    // A group in braces: the body of a message, an enum, a service, a oneof
    // or an rpc, or a message in the value of an option.
    block: $ => seq('{', repeat(choice($._item, ',')), '}'),

    // A group in angle brackets: the types of a map, as in map<string, T>,
    // or a message in the value of an option.
    type_arguments: $ => seq('<', elements($), '>'),

    element: $ => repeat1($._item),

    // A string in double quotes or single quotes. The content has a
    // precedence above the comment, so that // in a string is not a comment.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\\n]+/)),
          $.escape_sequence,
        )),
        token.immediate('"'),
      ),
      seq(
        '\'',
        repeat(choice(
          token.immediate(prec(1, /[^'\\\n]+/)),
          $.escape_sequence,
        )),
        token.immediate('\''),
      ),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[abfnrtv?\\'"]/,
      /\\[0-7]{1,3}/,
      /\\[xX][0-9a-fA-F]{1,2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{8}/,
    ))),

    // An integer in base 10, 16 or 8, or a floating-point number.
    number: _ => token(choice(
      /[0-9]+/,
      /0[xX][0-9a-fA-F]+/,
      /[0-9]+\.[0-9]*([eE][+-]?[0-9]+)?/,
      /[0-9]+[eE][+-]?[0-9]+/,
      /\.[0-9]+([eE][+-]?[0-9]+)?/,
    )),

    identifier: _ => /\.?[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
