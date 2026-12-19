/**
 * @file A small grammar of Thrift
 * @license MIT
 */

// xo writes this grammar from the interface definition language of Apache
// Thrift, for the code blocks of Markdown (D145). It copies no grammar of
// another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each definition. A file is a list of items:
// keywords, names, calls, literals, the punctuation and groups in
// parentheses, brackets, braces or angle brackets. A line break is white
// space. The highlight query finds the parts of a definition from the order
// of the items, such as the name after struct, or the name of a field
// before =.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "struct". The token identifier is the word
// of the grammar. The base types, such as i32 and string, the container
// types map, list and set, and the words true and false are identifiers,
// and the highlight query finds them by their names. An identifier can hold
// dots, as in shared.SharedService.
//
// A call is a name with ( right after it, with no space, such as a function
// of a service. A group in parentheses, brackets or angle brackets holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part. A group in braces,
// such as the body of a struct, holds its items with no element, because a
// field can end at a line break.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'const', 'cpp_include', 'enum', 'exception', 'extends', 'include',
  'namespace', 'oneway', 'optional', 'required', 'senum', 'service',
  'struct', 'throws', 'typedef', 'union', 'void',
];

/**
 * Returns the elements of a group, with a comma or a semicolon between two
 * of them. An element can be empty.
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(
    optional($.element),
    repeat(seq(choice(',', ';'), optional($.element))),
  );
}

module.exports = grammar({
  name: 'thrift',

  extras: $ => [
    /\s/,
    $.comment,
    $.doc_comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',', ';')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.call,
      $.string,
      $.number,
      '=',
      ':',
      '*',
      '-',
      '+',
      $.list,
      $.array,
      $.block,
      $.type_arguments,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the exceptions after throws, or the
    // annotations of a type.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets: a list in the value of a constant.
    array: $ => seq('[', elements($), ']'),

    // A group in braces: the body of a struct, an enum or a service, or a
    // map in the value of a constant.
    block: $ => seq('{', repeat(choice($._item, ',', ';')), '}'),

    // A group in angle brackets: the types of a container, as in
    // map<string, i32>.
    type_arguments: $ => seq('<', elements($), '>'),

    element: $ => repeat1($._item),

    // A function of a service, as in ping(1: i32 id).
    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A string in double quotes or single quotes. The content has a
    // precedence above the comment, so that // or # in a string is not a
    // comment.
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

    escape_sequence: _ => token.immediate(prec(1, /\\[^\n]/)),

    // An integer in base 10 or 16, or a floating-point number.
    number: _ => token(choice(
      /[0-9]+/,
      /0x[0-9a-fA-F]+/,
      /[0-9]+\.[0-9]*([eE][+-]?[0-9]+)?/,
      /[0-9]+[eE][+-]?[0-9]+/,
      /\.[0-9]+([eE][+-]?[0-9]+)?/,
    )),

    identifier: _ => /[A-Za-z_][A-Za-z0-9_.]*/,

    // A comment: // or # to the end of the line, or /* */.
    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('#', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),

    // A doc comment, /** */. It has a precedence above the comment, because
    // both tokens match it.
    doc_comment: _ => token(prec(1, seq(
      '/**',
      /[^*]*\*+([^/*][^*]*\*+)*/,
      '/',
    ))),
  },
});
